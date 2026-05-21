import type { WorkerNotionIdentitySummary } from "../notion/initiating-action.js";
import { shouldUseMockSalable, SalableApiError } from "./client.js";
import { checkSalableEntitlements, listSalableEntitlements } from "./entitlements.js";
import { listSalablePlans, summarizePlan } from "./plans.js";
import type {
	CheckSalableEntitlementsResult,
	PlanSummary,
	SalableDemoProductResult,
} from "./types.js";

// This is the purpose-built Custom Agent demo tool. It derives the Notion workspace
// ID from Worker runtime identity and uses that ID as the Salable Owner/Grantee for
// checking the gold_tier_access entitlement.
export const GOLD_TIER_ENTITLEMENT = "gold_tier_access" as const;

const SETUP_GUIDE: SalableDemoProductResult["setupGuide"] = {
	productName: "Salable Notion Demo",
	planName: "Gold Tier",
	entitlementName: GOLD_TIER_ENTITLEMENT,
	lineItemName: "Gold Tier Monthly Subscription",
	recommendedCurrency: "USD",
	recommendedInterval: "month",
	steps: [
		"Create or choose one active Product for the Notion workspace demo.",
		"Create an Entitlement named gold_tier_access. Entitlement names must be lowercase snake_case.",
		"Create an active paid Plan named Gold Tier under that Product.",
		"Attach gold_tier_access to the Gold Tier Plan.",
		"Add a recurring flat-rate monthly USD Line Item to the Plan, such as Gold Tier Monthly Subscription.",
		"Use createSalableQuickCheckoutLink with the workspace ID as the grantee to buy the Plan.",
		"After Checkout completes, run salable-demo-product again to verify the license check returns Gold Tier.",
	],
};

export async function runSalableDemoProduct(
	workerIdentity: WorkerNotionIdentitySummary,
): Promise<SalableDemoProductResult> {
	const source = shouldUseMockSalable() ? "mock" : "salable_api";
	const workspaceId = workerIdentity.workspaceId;
	const workspaceSummary = {
		available: workerIdentity.available,
		workspaceId,
		botId: workerIdentity.botId,
	};

	if (!workspaceId) {
		return {
			...baseResult(source, null, null, workspaceSummary),
			state: "workspace_unavailable",
			licensed: false,
			message:
				"I could not determine the Notion workspace ID from the Worker runtime, so I cannot perform the Salable workspace license check yet.",
			notes: [
				"Invoke this tool from a Notion Custom Agent so context.notion.users.me() can expose the Worker bot workspace ID.",
				"This tool intentionally does not accept a prompt-supplied grantee ID or workspace ID.",
			],
		};
	}

	let entitlementCheck: CheckSalableEntitlementsResult;
	try {
		entitlementCheck = await checkSalableEntitlements({
			granteeId: workspaceId,
			owner: workspaceId,
		});
	} catch (error) {
		return {
			...baseResult(source, workspaceId, workspaceId, workspaceSummary),
			state: "entitlement_check_failed",
			licensed: false,
			message:
				"I could not complete the Salable entitlement check for this workspace.",
			notes: [summarizeEntitlementError(error)],
		};
	}

	const matchingEntitlements = entitlementCheck.entitlements.filter(
		(entitlement) => entitlement.value === GOLD_TIER_ENTITLEMENT,
	);

	if (matchingEntitlements.length > 0) {
		return {
			...baseResult(source, workspaceId, workspaceId, workspaceSummary),
			state: "gold",
			licensed: true,
			message: "Welcome to Gold Tier.",
			entitlementCheck,
			matchingEntitlements,
			notes: [
				`Workspace ${workspaceId} has ${GOLD_TIER_ENTITLEMENT}.`,
			],
		};
	}

	const { existingGoldEntitlement, matchingPlans } = await findGoldTierSetup();
	const checkoutPlan = matchingPlans[0] ?? null;

	return {
		...baseResult(source, workspaceId, workspaceId, workspaceSummary),
		state: "basic",
		licensed: false,
		message: "You are on the Basic Tier.",
		entitlementCheck,
		matchingEntitlements: [],
		existingGoldEntitlement,
		matchingPlans,
		checkoutGuide: checkoutGuide(workspaceId, checkoutPlan),
		notes: checkoutPlan
			? [
					`No ${GOLD_TIER_ENTITLEMENT} entitlement was found for workspace ${workspaceId}.`,
					`A candidate Gold Tier plan exists: ${checkoutPlan.name} (${checkoutPlan.id}). Use createSalableQuickCheckoutLink with owner and grantee set to ${workspaceId}.`,
				]
			: [
					`No ${GOLD_TIER_ENTITLEMENT} entitlement was found for workspace ${workspaceId}.`,
					"Create a Product and paid Plan that includes gold_tier_access before generating Checkout.",
				],
	};
}

async function findGoldTierSetup(): Promise<{
	existingGoldEntitlement: SalableDemoProductResult["existingGoldEntitlement"];
	matchingPlans: PlanSummary[];
}> {
	const [entitlements, plans] = await Promise.all([
		listSalableEntitlements({ search: GOLD_TIER_ENTITLEMENT, limit: 10 }),
		listSalablePlans({ isActive: true, includeArchived: false, limit: 100 }),
	]);
	const goldEntitlements = entitlements.data.filter(
		(entitlement) => entitlement.name === GOLD_TIER_ENTITLEMENT,
	);
	const matchingPlans = plans.data
		.filter((plan) =>
			(plan.entitlements?.data ?? []).some(
				(entitlement) => entitlement.name === GOLD_TIER_ENTITLEMENT,
			),
		)
		.map(summarizePlan);

	return {
		existingGoldEntitlement: {
			found: goldEntitlements.length > 0,
			ids: goldEntitlements.map((entitlement) => entitlement.id),
		},
		matchingPlans,
	};
}

function baseResult(
	source: "salable_api" | "mock",
	granteeId: string | null,
	owner: string | null,
	workspaceIdentity: SalableDemoProductResult["workspaceIdentity"],
): SalableDemoProductResult {
	return {
		tool: "salable-demo-product",
		source,
		checkedEntitlement: GOLD_TIER_ENTITLEMENT,
		workspaceIdentity,
		granteeId,
		owner,
		state: "basic",
		licensed: false,
		message: "You are on the Basic Tier.",
		entitlementCheck: null,
		matchingEntitlements: [],
		existingGoldEntitlement: {
			found: false,
			ids: [],
		},
		matchingPlans: [],
		setupGuide: SETUP_GUIDE,
		checkoutGuide: checkoutGuide(owner, null),
		notes: [],
	};
}

function checkoutGuide(
	workspaceId: string | null,
	plan: PlanSummary | null,
): SalableDemoProductResult["checkoutGuide"] {
	return {
		ready: Boolean(workspaceId && plan),
		tool: "createSalableQuickCheckoutLink",
		input: {
			planId: plan?.id ?? null,
			owner: workspaceId,
			grantee: workspaceId,
			interval: "month",
			intervalCount: 1,
			currency: "USD",
			successUrl: null,
			cancelUrl: null,
			email: null,
			quantityLineItemSlug: null,
			quantity: null,
			initiatingActionContext: {
				userId: "<current Notion user ID visible to the Custom Agent>",
				workspaceId,
			},
		},
	};
}

function summarizeEntitlementError(error: unknown): string {
	if (error instanceof SalableApiError) {
		return `Salable entitlement check failed with HTTP ${error.status}. ${error.responseBody.slice(0, 240)}`;
	}

	return error instanceof Error
		? `Salable entitlement check failed: ${error.message}`
		: "Salable entitlement check failed for an unknown reason.";
}

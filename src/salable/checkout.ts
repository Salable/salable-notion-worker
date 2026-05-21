import { shouldUseMockSalable, salablePost } from "./client.js";
import { createMockCheckoutUrl } from "./mock.js";
import { retrieveSalablePlan, summarizePlan } from "./plans.js";
import type {
	CreateSalableQuickCheckoutLinkResult,
	SalableCheckoutResponse,
	SalableObject,
} from "./types.js";
import type { InitiatingActionSummary } from "../notion/initiating-action.js";

export async function createSalableQuickCheckoutLink(params: {
	planId: string;
	owner: string;
	grantee?: string | null;
	interval: "day" | "week" | "month" | "year" | null;
	intervalCount: number | null;
	currency?: string | null;
	successUrl?: string | null;
	cancelUrl?: string | null;
	email?: string | null;
	quantityLineItemSlug?: string | null;
	quantity?: number | null;
	initiatingAction: InitiatingActionSummary;
}): Promise<CreateSalableQuickCheckoutLinkResult> {
	const source = shouldUseMockSalable() ? "mock" : "salable_api";
	const planId = params.planId.trim();
	const owner = params.owner.trim();
	const grantee = params.grantee?.trim() || null;
	const currency = params.currency?.trim().toUpperCase() || null;
	const warnings: string[] = [...params.initiatingAction.warnings];

	if (!planId || !owner) {
		return {
			created: false,
			source,
			planId,
			owner,
			grantee,
			interval: params.interval,
			intervalCount: params.intervalCount,
			currency,
			checkoutUrl: null,
			plan: null,
			initiatingAction: params.initiatingAction,
			warnings,
			notes: ["Provide both planId and owner to create a checkout link."],
		};
	}

	if (!params.initiatingAction.validForWrite) {
		return {
			created: false,
			source,
			planId,
			owner,
			grantee,
			interval: params.interval,
			intervalCount: params.intervalCount,
			currency,
			checkoutUrl: null,
			plan: null,
			initiatingAction: params.initiatingAction,
			warnings: [
				...warnings,
				`Missing required initiating action context: ${params.initiatingAction.missingRequirements.join(", ")}.`,
			],
			notes: [
				"Checkout link creation is blocked until the Custom Agent supplies userId and workspaceId for this write action.",
			],
		};
	}

	const plan = await retrieveSalablePlan(planId);
	if (!plan) {
		return {
			created: false,
			source,
			planId,
			owner,
			grantee,
			interval: params.interval,
			intervalCount: params.intervalCount,
			currency,
			checkoutUrl: null,
			plan: null,
			initiatingAction: params.initiatingAction,
			warnings,
			notes: [`No Salable plan found for ID ${planId}.`],
		};
	}

	if (!plan.isActive || plan.archivedAt) {
		warnings.push(
			`Plan ${planId} is not active or is archived; checkout may fail in Salable.`,
		);
	}

	const metadata = buildQuantityMetadata(
		params.quantityLineItemSlug,
		params.quantity,
	);

	const checkout = shouldUseMockSalable()
		? createMockCheckoutUrl({ planId, owner, grantee })
		: (
				await salablePost<SalableObject<SalableCheckoutResponse>>("/api/checkout", {
					planId,
					owner,
					grantee,
					interval: params.interval,
					intervalCount: params.intervalCount,
					currency,
					successUrl: params.successUrl?.trim() || undefined,
					cancelUrl: params.cancelUrl?.trim() || undefined,
					email: params.email?.trim() || undefined,
					metadata,
				})
			).data;

	return {
		created: true,
		source,
		planId,
		owner,
		grantee,
		interval: params.interval,
		intervalCount: params.intervalCount,
		currency,
		checkoutUrl: checkout.url,
		plan: summarizePlan(plan),
		initiatingAction: params.initiatingAction,
		warnings,
		notes: [
			"Hosted Salable Checkout link created. Complete the Checkout URL manually, then inspect subscriptions and entitlements for the owner and grantee.",
		],
	};
}

function buildQuantityMetadata(
	slug: string | null | undefined,
	quantity: number | null | undefined,
): Record<string, { quantity: number }> | undefined {
	const cleanSlug = slug?.trim();

	if (!cleanSlug || quantity == null) {
		return undefined;
	}

	return {
		[cleanSlug]: {
			quantity: Math.max(1, Math.trunc(quantity)),
		},
	};
}

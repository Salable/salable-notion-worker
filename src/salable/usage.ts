import type { WorkerNotionIdentitySummary } from "../notion/initiating-action.js";
import type { InitiatingActionSummary } from "../notion/initiating-action.js";
import { salableGet, SalableApiError, salablePost, shouldUseMockSalable } from "./client.js";
import { checkSalableEntitlements } from "./entitlements.js";
import type {
	RecordSalableUsageResult,
	SalableList,
	SalableMeteredPromptDemoResult,
	SalablePromptUsageResult,
} from "./types.js";

export const METERED_PROMPT_ACCESS_ENTITLEMENT = "metered_prompt_access" as const;
export const PROMPT_USAGE_METERING_ENTITLEMENT = "prompt_usage_metering" as const;
export const PROMPT_CHARACTER_BLOCKS_METER = "prompt_character_blocks" as const;
export const PROMPT_CHARACTER_BILLING_UNIT_SIZE = 1000 as const;

const PROMPT_DEMO_SETUP_GUIDE: SalableMeteredPromptDemoResult["setupGuide"] = {
	productName: "Salable Metered Prompt Demo",
	planName: "Prompt Metered Pro",
	accessEntitlementName: METERED_PROMPT_ACCESS_ENTITLEMENT,
	meteringEntitlementName: PROMPT_USAGE_METERING_ENTITLEMENT,
	baseLineItemName: "Prompt Platform Access",
	meteredLineItemName: "Prompt Character Blocks",
	meterSlug: PROMPT_CHARACTER_BLOCKS_METER,
	steps: [
		"Create or choose one active Product for the metered prompt demo.",
		"Create Entitlements named metered_prompt_access and prompt_usage_metering.",
		"Create an active paid Plan with both Entitlements attached.",
		"Add a recurring flat-rate base Line Item to the Plan.",
		"Add a recurring metered Line Item using meter slug prompt_character_blocks.",
		"Create Checkout with the Notion workspace ID as both owner and grantee.",
		"After Checkout completes, run salable-metered-prompt-demo with promptText and an idempotencyKey.",
	],
};

export async function recordSalableUsage(params: {
	owner: string;
	meterSlug: string;
	increment: number;
	idempotencyKey?: string | null;
	dryRun?: boolean | null;
	initiatingAction: InitiatingActionSummary;
}): Promise<RecordSalableUsageResult> {
	const source = shouldUseMockSalable() ? "mock" : "salable_api";
	const owner = params.owner.trim();
	const meterSlug = params.meterSlug.trim();
	const increment = Math.max(1, Math.trunc(params.increment));
	const idempotencyKey = params.idempotencyKey?.trim() || null;
	const dryRun = Boolean(params.dryRun);
	const warnings = [...params.initiatingAction.warnings];

	if (!owner || !meterSlug) {
		return usageBlocked({
			source,
			owner,
			meterSlug,
			increment,
			idempotencyKey,
			dryRun,
			initiatingAction: params.initiatingAction,
			warnings,
			notes: ["Provide both owner and meterSlug."],
		});
	}

	if (!dryRun && !params.initiatingAction.validForWrite) {
		return usageBlocked({
			source,
			owner,
			meterSlug,
			increment,
			idempotencyKey,
			dryRun,
			initiatingAction: params.initiatingAction,
			warnings: [
				...warnings,
				`Missing required initiating action context: ${params.initiatingAction.missingRequirements.join(", ")}.`,
			],
			notes: ["Usage recording is blocked until userId and workspaceId are supplied."],
		});
	}

	if (!dryRun && !idempotencyKey) {
		return usageBlocked({
			source,
			owner,
			meterSlug,
			increment,
			idempotencyKey,
			dryRun,
			initiatingAction: params.initiatingAction,
			warnings,
			notes: ["Provide an idempotencyKey to record billable usage."],
		});
	}

	if (!dryRun && !shouldUseMockSalable()) {
		await salablePost<void>(
			"/api/usage/record",
			{ owner, meterSlug, increment },
			{ idempotencyKey },
		);
	}

	return {
		created: !dryRun,
		recorded: !dryRun,
		dryRun,
		source,
		initiatingAction: params.initiatingAction,
		warnings,
		notes: [
			dryRun
				? "Dry run only; no usage was recorded."
				: `Recorded ${increment} usage unit(s) for ${owner} on meter ${meterSlug}.`,
		],
		owner,
		meterSlug,
		increment,
		idempotencyKey,
	};
}

export async function getSalablePromptUsage(params: {
	workerIdentity: WorkerNotionIdentitySummary;
	owner?: string | null;
	meterSlug?: string | null;
	status?: string | null;
}): Promise<SalablePromptUsageResult> {
	const source = shouldUseMockSalable() ? "mock" : "salable_api";
	const owner = params.owner?.trim() || params.workerIdentity.workspaceId;
	const meterSlug = params.meterSlug?.trim() || PROMPT_CHARACTER_BLOCKS_METER;
	const status = params.status?.trim() || "current";

	if (!owner) {
		return {
			source,
			owner: null,
			meterSlug,
			status,
			count: 0,
			hasMore: false,
			usageRecords: [],
			notes: ["No owner was supplied and the Worker runtime workspace ID is unavailable."],
		};
	}

	if (shouldUseMockSalable()) {
		return {
			source,
			owner,
			meterSlug,
			status,
			count: 0,
			hasMore: false,
			usageRecords: [],
			notes: ["Mock prompt usage starts at zero."],
		};
	}

	try {
		const page = await salableGet<SalableList<Record<string, unknown>>>(
			"/api/usage-records",
			{ owner, meterSlug, status, limit: 10 },
		);
		const count = page.data.reduce((total, record) => {
			const value = typeof record.count === "number" ? record.count : 0;
			return total + value;
		}, 0);

		return {
			source,
			owner,
			meterSlug,
			status,
			count,
			hasMore: page.hasMore,
			usageRecords: page.data,
			notes: [],
		};
	} catch (error) {
		if (error instanceof SalableApiError && error.status === 404) {
			return {
				source,
				owner,
				meterSlug,
				status,
				count: 0,
				hasMore: false,
				usageRecords: [],
				notes: [
					"No usage records found. The owner may not have completed Checkout for a Plan with this metered Line Item yet.",
				],
			};
		}

		throw error;
	}
}

export async function runSalableMeteredPromptDemo(params: {
	workerIdentity: WorkerNotionIdentitySummary;
	promptText: string;
	idempotencyKey?: string | null;
	dryRun?: boolean | null;
	initiatingAction: InitiatingActionSummary;
}): Promise<SalableMeteredPromptDemoResult> {
	const source = shouldUseMockSalable() ? "mock" : "salable_api";
	const workspaceId = params.workerIdentity.workspaceId;
	const characterCount = Array.from(params.promptText).length;
	const billedUnits = Math.max(
		1,
		Math.ceil(characterCount / PROMPT_CHARACTER_BILLING_UNIT_SIZE),
	);
	const idempotencyKey = params.idempotencyKey?.trim() || null;
	const dryRun = Boolean(params.dryRun);
	const base = basePromptResult({
		source,
		workerIdentity: params.workerIdentity,
		characterCount,
		billedUnits,
		idempotencyKey,
		dryRun,
		initiatingAction: params.initiatingAction,
	});

	if (!workspaceId) {
		return {
			...base,
			state: "workspace_unavailable",
			licensed: false,
			notes: [
				"Invoke this tool from a Notion Custom Agent so context.notion.users.me() can expose the Worker bot workspace ID.",
				"This tool intentionally does not accept a prompt-supplied owner or grantee ID.",
			],
		};
	}

	let entitlementCheck;
	try {
		entitlementCheck = await checkSalableEntitlements({
			granteeId: workspaceId,
			owner: workspaceId,
		});
	} catch (error) {
		return {
			...base,
			state: "entitlement_check_failed",
			licensed: false,
			notes: [summarizeUsageError(error, "Entitlement check")],
		};
	}

	const hasAccess = entitlementCheck.entitlements.some(
		(entitlement) => entitlement.value === METERED_PROMPT_ACCESS_ENTITLEMENT,
	);
	if (!hasAccess) {
		return {
			...base,
			state: "basic",
			licensed: false,
			entitlementCheck,
			notes: [
				`Workspace ${workspaceId} does not have ${METERED_PROMPT_ACCESS_ENTITLEMENT}; no usage was recorded.`,
				"Create or purchase the metered prompt demo Plan before recording usage.",
			],
		};
	}

	if (!dryRun && !idempotencyKey) {
		return {
			...base,
			state: "usage_record_failed",
			licensed: true,
			entitlementCheck,
			notes: ["Provide an idempotencyKey before recording billable usage."],
		};
	}

	try {
		const usageWrite = await recordSalableUsage({
			owner: workspaceId,
			meterSlug: PROMPT_CHARACTER_BLOCKS_METER,
			increment: billedUnits,
			idempotencyKey,
			dryRun,
			initiatingAction: params.initiatingAction,
		});
		if (!usageWrite.recorded && !dryRun) {
			return {
				...base,
				state: "usage_record_failed",
				licensed: true,
				entitlementCheck,
				notes: usageWrite.notes,
			};
		}
	} catch (error) {
		return {
			...base,
			state: "usage_record_failed",
			licensed: true,
			entitlementCheck,
			notes: [summarizeUsageError(error, "Usage recording")],
		};
	}

	const usage = await getSalablePromptUsage({
		workerIdentity: params.workerIdentity,
		owner: workspaceId,
		meterSlug: PROMPT_CHARACTER_BLOCKS_METER,
		status: "current",
	});

	return {
		...base,
		created: !dryRun,
		state: "metered",
		licensed: true,
		entitlementCheck,
		usage,
		notes: [
			dryRun
				? `Dry run: ${characterCount} character(s) would bill ${billedUnits} prompt character block(s).`
				: `Recorded ${billedUnits} prompt character block(s) for ${characterCount} character(s).`,
		],
	};
}

function usageBlocked(params: {
	source: "mock" | "salable_api";
	owner: string;
	meterSlug: string;
	increment: number;
	idempotencyKey: string | null;
	dryRun: boolean;
	initiatingAction: InitiatingActionSummary;
	warnings: string[];
	notes: string[];
}): RecordSalableUsageResult {
	return {
		created: false,
		recorded: false,
		dryRun: params.dryRun,
		source: params.source,
		initiatingAction: params.initiatingAction,
		warnings: params.warnings,
		notes: params.notes,
		owner: params.owner,
		meterSlug: params.meterSlug,
		increment: params.increment,
		idempotencyKey: params.idempotencyKey,
	};
}

function basePromptResult(params: {
	source: "mock" | "salable_api";
	workerIdentity: WorkerNotionIdentitySummary;
	characterCount: number;
	billedUnits: number;
	idempotencyKey: string | null;
	dryRun: boolean;
	initiatingAction: InitiatingActionSummary;
}): SalableMeteredPromptDemoResult {
	const workspaceId = params.workerIdentity.workspaceId;
	return {
		tool: "salable-metered-prompt-demo",
		created: false,
		source: params.source,
		initiatingAction: params.initiatingAction,
		warnings: [...params.initiatingAction.warnings],
		notes: [],
		checkedEntitlement: METERED_PROMPT_ACCESS_ENTITLEMENT,
		workspaceIdentity: {
			available: params.workerIdentity.available,
			workspaceId,
			botId: params.workerIdentity.botId,
		},
		owner: workspaceId,
		granteeId: workspaceId,
		meterSlug: PROMPT_CHARACTER_BLOCKS_METER,
		state: "basic",
		licensed: false,
		dryRun: params.dryRun,
		characterCount: params.characterCount,
		billingUnitSize: PROMPT_CHARACTER_BILLING_UNIT_SIZE,
		billedUnits: params.billedUnits,
		idempotencyKey: params.idempotencyKey,
		entitlementCheck: null,
		usage: null,
		setupGuide: PROMPT_DEMO_SETUP_GUIDE,
		checkoutGuide: {
			ready: false,
			tool: "createSalableQuickCheckoutLink",
			input: {
				planId: null,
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
					userId: params.initiatingAction.userId ?? "<current Notion user ID visible to the Custom Agent>",
					workspaceId,
				},
			},
		},
	};
}

function summarizeUsageError(error: unknown, label: string): string {
	if (error instanceof SalableApiError) {
		return `${label} failed with HTTP ${error.status}: ${error.responseBody.slice(0, 240)}`;
	}
	return error instanceof Error
		? `${label} failed: ${error.message}`
		: `${label} failed for an unknown reason.`;
}

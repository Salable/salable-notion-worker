import type { InitiatingActionSummary } from "../notion/initiating-action.js";
import { shouldUseMockSalable, salablePost } from "./client.js";
import { GOLD_TIER_ENTITLEMENT } from "./demo.js";
import { listSalableEntitlements } from "./entitlements.js";
import {
	createMockCheckoutUrl,
	mockEntitlements,
	mockPlans,
	mockProducts,
} from "./mock.js";
import {
	listSalablePlans,
	retrieveSalablePlan,
	summarizePlan,
} from "./plans.js";
import {
	listSalableProducts,
	summarizeProduct,
} from "./products.js";
import type {
	CreateSalableEntitlementResult,
	CreateSalableFlatRatePlanResult,
	CreateSalableMeteredPromptPlanResult,
	CreateSalableProductResult,
	PlanSummary,
	ProductSummary,
	SalableEntitlement,
	SalableObject,
	SalablePlan,
	SalableProduct,
	SetupSalableGoldTierDemoResult,
	SetupSalableMeteredPromptDemoResult,
} from "./types.js";

// Catalog writes are intentionally narrow. The Worker supports the common demo path
// (Product -> Entitlement -> recurring flat-rate Plan) instead of a raw plan editor
// that could mutate arbitrary nested Salable catalog state.
type SavePlanResponseData = Pick<
	SalablePlan,
	| "id"
	| "organisation"
	| "name"
	| "isActive"
	| "productId"
	| "tierTagId"
	| "trialPeriodDays"
	| "archivedAt"
	| "createdAt"
	| "updatedAt"
>;

type SavePlanResponse = SalableObject<SavePlanResponseData>;

const DEFAULT_GOLD_PRODUCT_NAME = "Salable Notion Demo";
const DEFAULT_GOLD_PLAN_NAME = "Gold Tier";
const DEFAULT_GOLD_LINE_ITEM_NAME = "Gold Tier Monthly Subscription";
const DEFAULT_GOLD_LINE_ITEM_SLUG = "gold_tier_monthly";
const DEFAULT_GOLD_UNIT_AMOUNT = 4900;
const DEFAULT_GOLD_CURRENCY = "USD";
const DEFAULT_METERED_PRODUCT_NAME = "Salable Metered Prompt Demo";
const DEFAULT_METERED_PLAN_NAME = "Prompt Metered Pro";
const DEFAULT_METERED_ACCESS_ENTITLEMENT = "metered_prompt_access";
const DEFAULT_METERED_USAGE_ENTITLEMENT = "prompt_usage_metering";
const DEFAULT_PROMPT_BASE_LINE_ITEM_NAME = "Prompt Platform Access";
const DEFAULT_PROMPT_BASE_LINE_ITEM_SLUG = "prompt_platform_access";
const DEFAULT_PROMPT_METERED_LINE_ITEM_NAME = "Prompt Character Blocks";
const DEFAULT_PROMPT_METERED_LINE_ITEM_SLUG = "prompt_character_blocks";
const DEFAULT_PROMPT_METER_SLUG = "prompt_character_blocks";
const DEFAULT_PROMPT_BASE_UNIT_AMOUNT = 4900;
const DEFAULT_PROMPT_METERED_UNIT_AMOUNT = 1;

export async function createSalableProduct(params: {
	name: string;
	isActive?: boolean | null;
	initiatingAction: InitiatingActionSummary;
}): Promise<CreateSalableProductResult> {
	const source = shouldUseMockSalable() ? "mock" : "salable_api";
	const name = params.name.trim();
	const warnings = [...params.initiatingAction.warnings];

	if (!params.initiatingAction.validForWrite) {
		return blockedProduct(source, params.initiatingAction, warnings);
	}

	if (!name) {
		return {
			created: false,
			source,
			initiatingAction: params.initiatingAction,
			warnings,
			notes: ["Provide a product name."],
			product: null,
		};
	}

	const product = shouldUseMockSalable()
		? createMockProduct(name, params.isActive ?? true)
		: (
				await salablePost<SalableObject<SalableProduct>>("/api/products", {
					name,
					isActive: params.isActive ?? true,
				})
			).data;

	return {
		created: true,
		source,
		initiatingAction: params.initiatingAction,
		warnings,
		notes: [`Created Salable product ${product.name} (${product.id}).`],
		product: summarizeProduct(product),
	};
}

export async function createSalableEntitlement(params: {
	name: string;
	initiatingAction: InitiatingActionSummary;
}): Promise<CreateSalableEntitlementResult> {
	const source = shouldUseMockSalable() ? "mock" : "salable_api";
	const name = params.name.trim();
	const warnings = [...params.initiatingAction.warnings];

	if (!params.initiatingAction.validForWrite) {
		return blockedEntitlement(source, params.initiatingAction, warnings);
	}

	if (!isValidEntitlementName(name)) {
		return {
			created: false,
			source,
			initiatingAction: params.initiatingAction,
			warnings,
			notes: [
				"Entitlement names must use lowercase snake_case letters, such as gold_tier_access.",
			],
			entitlement: null,
		};
	}

	const entitlement = shouldUseMockSalable()
		? createMockEntitlement(name)
		: (
				await salablePost<SalableObject<SalableEntitlement>>("/api/entitlements", {
					name,
				})
			).data;

	return {
		created: true,
		source,
		initiatingAction: params.initiatingAction,
		warnings,
		notes: [`Created Salable entitlement ${entitlement.name} (${entitlement.id}).`],
		entitlement,
	};
}

export async function createSalableFlatRatePlan(params: {
	productId: string;
	planName: string;
	entitlementIds: string[];
	lineItemName: string;
	lineItemSlug: string;
	unitAmount: number;
	currency?: string | null;
	interval?: "month" | "year" | "week" | "day" | null;
	intervalCount?: number | null;
	initiatingAction: InitiatingActionSummary;
}): Promise<CreateSalableFlatRatePlanResult> {
	const source = shouldUseMockSalable() ? "mock" : "salable_api";
	const request = cleanFlatRatePlanRequest(params);
	const warnings = [...params.initiatingAction.warnings];

	if (!params.initiatingAction.validForWrite) {
		return blockedPlan(source, params.initiatingAction, warnings, request);
	}

	const validationNotes = validateFlatRatePlanRequest(request);
	if (validationNotes.length > 0) {
		return {
			created: false,
			source,
			initiatingAction: params.initiatingAction,
			warnings,
			notes: validationNotes,
			plan: null,
			request,
		};
	}

	const plan = shouldUseMockSalable()
		? saveMockFlatRatePlan(request)
		: await saveFlatRatePlanWithApi(request);

	return {
		created: true,
		source,
		initiatingAction: params.initiatingAction,
		warnings,
		notes: [`Created Salable flat-rate plan ${plan.name} (${plan.id}).`],
		plan: summarizePlan(plan),
		request,
	};
}

export async function createSalableMeteredPromptPlan(params: {
	productId: string;
	planName: string;
	entitlementIds: string[];
	baseLineItemName?: string | null;
	baseLineItemSlug?: string | null;
	baseUnitAmount?: number | null;
	meteredLineItemName?: string | null;
	meteredLineItemSlug?: string | null;
	meterSlug?: string | null;
	meteredUnitAmount?: number | null;
	currency?: string | null;
	interval?: "month" | "year" | "week" | "day" | null;
	intervalCount?: number | null;
	initiatingAction: InitiatingActionSummary;
}): Promise<CreateSalableMeteredPromptPlanResult> {
	const source = shouldUseMockSalable() ? "mock" : "salable_api";
	const request = cleanMeteredPromptPlanRequest(params);
	const warnings = [...params.initiatingAction.warnings];

	if (!params.initiatingAction.validForWrite) {
		return blockedMeteredPlan(source, params.initiatingAction, warnings, request);
	}

	const validationNotes = validateMeteredPromptPlanRequest(request);
	if (validationNotes.length > 0) {
		return {
			created: false,
			source,
			initiatingAction: params.initiatingAction,
			warnings,
			notes: validationNotes,
			plan: null,
			request,
		};
	}

	const plan = shouldUseMockSalable()
		? saveMockMeteredPromptPlan(request)
		: await saveMeteredPromptPlanWithApi(request);

	return {
		created: true,
		source,
		initiatingAction: params.initiatingAction,
		warnings,
		notes: [
			`Created Salable metered prompt plan ${plan.name} (${plan.id}) with meter ${request.meterSlug}.`,
		],
		plan: summarizePlan(plan),
		request,
	};
}

export async function setupSalableGoldTierDemo(params: {
	productName?: string | null;
	planName?: string | null;
	unitAmount?: number | null;
	currency?: string | null;
	initiatingAction: InitiatingActionSummary;
}): Promise<SetupSalableGoldTierDemoResult> {
	const source = shouldUseMockSalable() ? "mock" : "salable_api";
	const warnings = [...params.initiatingAction.warnings];
	const productName = params.productName?.trim() || DEFAULT_GOLD_PRODUCT_NAME;
	const planName = params.planName?.trim() || DEFAULT_GOLD_PLAN_NAME;
	const unitAmount = Math.max(0, Math.trunc(params.unitAmount ?? DEFAULT_GOLD_UNIT_AMOUNT));
	const currency = (params.currency?.trim() || DEFAULT_GOLD_CURRENCY).toUpperCase();

	if (!params.initiatingAction.validForWrite) {
		return blockedGoldSetup(source, params.initiatingAction, warnings);
	}

	const steps: SetupSalableGoldTierDemoResult["steps"] = [];
	const productResult = await findOrCreateProduct(productName, params.initiatingAction);
	steps.push({
		name: "product",
		created: productResult.created,
		id: productResult.product?.id ?? null,
	});

	if (!productResult.product) {
		return {
			created: false,
			source,
			initiatingAction: params.initiatingAction,
			warnings,
			notes: ["Could not create or find the demo Product."],
			product: null,
			entitlement: null,
			plan: null,
			checkoutGuide: goldCheckoutGuide(null, null, params.initiatingAction.workspaceId),
			steps,
		};
	}

	const entitlementResult = await findOrCreateEntitlement(
		GOLD_TIER_ENTITLEMENT,
		params.initiatingAction,
	);
	steps.push({
		name: "entitlement",
		created: entitlementResult.created,
		id: entitlementResult.entitlement?.id ?? null,
	});

	if (!entitlementResult.entitlement) {
		return {
			created: false,
			source,
			initiatingAction: params.initiatingAction,
			warnings,
			notes: ["Could not create or find the gold_tier_access Entitlement."],
			product: productResult.product,
			entitlement: null,
			plan: null,
			checkoutGuide: goldCheckoutGuide(null, null, params.initiatingAction.workspaceId),
			steps,
		};
	}

	const existingPlan = await findPlanWithEntitlement(
		productResult.product.id,
		GOLD_TIER_ENTITLEMENT,
	);

	let planResult: CreateSalableFlatRatePlanResult | null = null;
	let plan = existingPlan;

	if (!plan) {
		planResult = await createSalableFlatRatePlan({
			productId: productResult.product.id,
			planName,
			entitlementIds: [entitlementResult.entitlement.id],
			lineItemName: DEFAULT_GOLD_LINE_ITEM_NAME,
			lineItemSlug: DEFAULT_GOLD_LINE_ITEM_SLUG,
			unitAmount,
			currency,
			interval: "month",
			intervalCount: 1,
			initiatingAction: params.initiatingAction,
		});
		plan = planResult.plan;
	}

	steps.push({
		name: "plan",
		created: Boolean(planResult?.created),
		id: plan?.id ?? null,
	});

	return {
		created: steps.some((step) => step.created),
		source,
		initiatingAction: params.initiatingAction,
		warnings,
		notes: plan
			? [
					`Gold Tier demo setup is ready. Use createSalableQuickCheckoutLink with owner and grantee set to the workspace ID.`,
				]
			: ["Gold Tier demo setup is incomplete; no plan is available."],
		product: productResult.product,
		entitlement: entitlementResult.entitlement,
		plan,
		checkoutGuide: goldCheckoutGuide(
			plan,
			params.initiatingAction.userId,
			params.initiatingAction.workspaceId,
		),
		steps,
	};
}

export async function setupSalableMeteredPromptDemo(params: {
	productName?: string | null;
	planName?: string | null;
	baseUnitAmount?: number | null;
	meteredUnitAmount?: number | null;
	currency?: string | null;
	initiatingAction: InitiatingActionSummary;
}): Promise<SetupSalableMeteredPromptDemoResult> {
	const source = shouldUseMockSalable() ? "mock" : "salable_api";
	const warnings = [...params.initiatingAction.warnings];
	const productName = params.productName?.trim() || DEFAULT_METERED_PRODUCT_NAME;
	const planName = params.planName?.trim() || DEFAULT_METERED_PLAN_NAME;
	const baseUnitAmount = Math.max(
		0,
		Math.trunc(params.baseUnitAmount ?? DEFAULT_PROMPT_BASE_UNIT_AMOUNT),
	);
	const meteredUnitAmount = Math.max(
		0,
		Number(params.meteredUnitAmount ?? DEFAULT_PROMPT_METERED_UNIT_AMOUNT),
	);
	const currency = (params.currency?.trim() || DEFAULT_GOLD_CURRENCY).toUpperCase();

	if (!params.initiatingAction.validForWrite) {
		return blockedMeteredSetup(source, params.initiatingAction, warnings);
	}

	const steps: SetupSalableMeteredPromptDemoResult["steps"] = [];
	const productResult = await findOrCreateProduct(productName, params.initiatingAction);
	steps.push({
		name: "product",
		created: productResult.created,
		id: productResult.product?.id ?? null,
	});

	if (!productResult.product) {
		return meteredSetupResult({
			source,
			initiatingAction: params.initiatingAction,
			warnings,
			notes: ["Could not create or find the metered prompt demo Product."],
			product: null,
			accessEntitlement: null,
			meteringEntitlement: null,
			plan: null,
			steps,
		});
	}

	const accessEntitlementResult = await findOrCreateEntitlement(
		DEFAULT_METERED_ACCESS_ENTITLEMENT,
		params.initiatingAction,
	);
	steps.push({
		name: "accessEntitlement",
		created: accessEntitlementResult.created,
		id: accessEntitlementResult.entitlement?.id ?? null,
	});
	const meteringEntitlementResult = await findOrCreateEntitlement(
		DEFAULT_METERED_USAGE_ENTITLEMENT,
		params.initiatingAction,
	);
	steps.push({
		name: "meteringEntitlement",
		created: meteringEntitlementResult.created,
		id: meteringEntitlementResult.entitlement?.id ?? null,
	});

	if (!accessEntitlementResult.entitlement || !meteringEntitlementResult.entitlement) {
		return meteredSetupResult({
			source,
			initiatingAction: params.initiatingAction,
			warnings,
			notes: ["Could not create or find both metered prompt demo Entitlements."],
			product: productResult.product,
			accessEntitlement: accessEntitlementResult.entitlement,
			meteringEntitlement: meteringEntitlementResult.entitlement,
			plan: null,
			steps,
		});
	}

	const existingPlan = await findPlanWithEntitlement(
		productResult.product.id,
		DEFAULT_METERED_ACCESS_ENTITLEMENT,
	);
	let planResult: CreateSalableMeteredPromptPlanResult | null = null;
	let plan = existingPlan;

	if (!plan) {
		planResult = await createSalableMeteredPromptPlan({
			productId: productResult.product.id,
			planName,
			entitlementIds: [
				accessEntitlementResult.entitlement.id,
				meteringEntitlementResult.entitlement.id,
			],
			baseUnitAmount,
			meteredUnitAmount,
			currency,
			interval: "month",
			intervalCount: 1,
			initiatingAction: params.initiatingAction,
		});
		plan = planResult.plan;
	}

	steps.push({
		name: "meteredPlan",
		created: Boolean(planResult?.created),
		id: plan?.id ?? null,
	});

	return meteredSetupResult({
		source,
		initiatingAction: params.initiatingAction,
		warnings,
		notes: plan
			? [
					`Metered prompt demo setup is ready. Use createSalableQuickCheckoutLink with owner and grantee set to the workspace ID.`,
				]
			: ["Metered prompt demo setup is incomplete; no plan is available."],
		product: productResult.product,
		accessEntitlement: accessEntitlementResult.entitlement,
		meteringEntitlement: meteringEntitlementResult.entitlement,
		plan,
		steps,
	});
}

// This helper is used by the one-call demo setup. The Custom Agent instructions
// prefer the step-by-step tools when the goal is to teach users how the app is built.
async function findOrCreateProduct(
	name: string,
	initiatingAction: InitiatingActionSummary,
): Promise<CreateSalableProductResult> {
	const page = await listSalableProducts({ search: name, limit: 10 });
	const existing = page.data.find((product) => product.name === name && !product.archivedAt);

	if (existing) {
		return {
			created: false,
			source: shouldUseMockSalable() ? "mock" : "salable_api",
			initiatingAction,
			warnings: [...initiatingAction.warnings],
			notes: [`Found existing Salable product ${existing.name} (${existing.id}).`],
			product: summarizeProduct(existing),
		};
	}

	return createSalableProduct({ name, isActive: true, initiatingAction });
}

async function findOrCreateEntitlement(
	name: string,
	initiatingAction: InitiatingActionSummary,
): Promise<CreateSalableEntitlementResult> {
	const page = await listSalableEntitlements({ search: name, limit: 10 });
	const existing = page.data.find((entitlement) => entitlement.name === name);

	if (existing) {
		return {
			created: false,
			source: shouldUseMockSalable() ? "mock" : "salable_api",
			initiatingAction,
			warnings: [...initiatingAction.warnings],
			notes: [`Found existing Salable entitlement ${existing.name} (${existing.id}).`],
			entitlement: existing,
		};
	}

	return createSalableEntitlement({ name, initiatingAction });
}

async function findPlanWithEntitlement(
	productId: string,
	entitlementName: string,
): Promise<PlanSummary | null> {
	const page = await listSalablePlans({
		productId,
		isActive: true,
		includeArchived: false,
		limit: 100,
	});
	const plan = page.data.find((candidate) =>
		(candidate.entitlements?.data ?? []).some(
			(entitlement) => entitlement.name === entitlementName,
		),
	);

	return plan ? summarizePlan(plan) : null;
}

async function saveFlatRatePlanWithApi(
	request: CreateSalableFlatRatePlanResult["request"],
): Promise<SalablePlan> {
	const response = await salablePost<SavePlanResponse>("/api/plans/save", {
		productId: request.productId,
		name: request.planName,
		entitlements: request.entitlementIds,
		isActive: true,
		lineItems: [
			{
				name: request.lineItemName,
				slug: request.lineItemSlug,
				nickname: request.lineItemName,
				priceType: "flat_rate",
				intervalType: "recurring",
				billingScheme: "flat_rate",
				isActive: true,
				maxQuantity: 1,
				allowChangingQuantity: false,
				tiersMode: null,
				minQuantity: 1,
				meterSlug: null,
				unitLabel: null,
				prices: [
					{
						defaultCurrency: request.currency,
						interval: request.interval,
						intervalCount: request.intervalCount,
						currencyOptions: [
							{
								currency: request.currency,
								unitAmount: request.unitAmount,
							},
						],
					},
				],
			},
		],
	});
	const plan = await retrieveSalablePlan(response.data.id);

	return plan ?? { ...response.data, lineItems: undefined, entitlements: undefined };
}

async function saveMeteredPromptPlanWithApi(
	request: CreateSalableMeteredPromptPlanResult["request"],
): Promise<SalablePlan> {
	const response = await salablePost<SavePlanResponse>("/api/plans/save", {
		productId: request.productId,
		name: request.planName,
		entitlements: request.entitlementIds,
		isActive: true,
		lineItems: [
			{
				name: request.baseLineItemName,
				slug: request.baseLineItemSlug,
				nickname: request.baseLineItemName,
				priceType: "flat_rate",
				intervalType: "recurring",
				billingScheme: "flat_rate",
				isActive: true,
				maxQuantity: 1,
				allowChangingQuantity: false,
				tiersMode: null,
				minQuantity: 1,
				meterSlug: null,
				unitLabel: null,
				prices: [
					{
						defaultCurrency: request.currency,
						interval: request.interval,
						intervalCount: request.intervalCount,
						currencyOptions: [
							{
								currency: request.currency,
								unitAmount: request.baseUnitAmount,
							},
						],
					},
				],
			},
			{
				name: request.meteredLineItemName,
				slug: request.meteredLineItemSlug,
				nickname: request.meteredLineItemName,
				priceType: "metered",
				intervalType: "recurring",
				billingScheme: "per_unit",
				isActive: true,
				maxQuantity: 1,
				allowChangingQuantity: false,
				tiersMode: null,
				minQuantity: 1,
				meterSlug: request.meterSlug,
				unitLabel: "1,000 characters",
				prices: [
					{
						defaultCurrency: request.currency,
						interval: request.interval,
						intervalCount: request.intervalCount,
						currencyOptions: [
							{
								currency: request.currency,
								unitAmount: request.meteredUnitAmount,
							},
						],
					},
				],
			},
		],
	});
	const plan = await retrieveSalablePlan(response.data.id);

	return plan ?? { ...response.data, lineItems: undefined, entitlements: undefined };
}

function cleanFlatRatePlanRequest(params: {
	productId: string;
	planName: string;
	entitlementIds: string[];
	lineItemName: string;
	lineItemSlug: string;
	unitAmount: number;
	currency?: string | null;
	interval?: "month" | "year" | "week" | "day" | null;
	intervalCount?: number | null;
}): CreateSalableFlatRatePlanResult["request"] {
	return {
		productId: params.productId.trim(),
		planName: params.planName.trim(),
		entitlementIds: params.entitlementIds.map((id) => id.trim()).filter(Boolean),
		lineItemName: params.lineItemName.trim(),
		lineItemSlug: params.lineItemSlug.trim(),
		unitAmount: Math.max(0, Math.trunc(params.unitAmount)),
		currency: (params.currency?.trim() || DEFAULT_GOLD_CURRENCY).toUpperCase(),
		interval: params.interval ?? "month",
		intervalCount: Math.max(1, Math.trunc(params.intervalCount ?? 1)),
	};
}

function cleanMeteredPromptPlanRequest(params: {
	productId: string;
	planName: string;
	entitlementIds: string[];
	baseLineItemName?: string | null;
	baseLineItemSlug?: string | null;
	baseUnitAmount?: number | null;
	meteredLineItemName?: string | null;
	meteredLineItemSlug?: string | null;
	meterSlug?: string | null;
	meteredUnitAmount?: number | null;
	currency?: string | null;
	interval?: "month" | "year" | "week" | "day" | null;
	intervalCount?: number | null;
}): CreateSalableMeteredPromptPlanResult["request"] {
	return {
		productId: params.productId.trim(),
		planName: params.planName.trim(),
		entitlementIds: params.entitlementIds.map((id) => id.trim()).filter(Boolean),
		baseLineItemName:
			params.baseLineItemName?.trim() || DEFAULT_PROMPT_BASE_LINE_ITEM_NAME,
		baseLineItemSlug:
			params.baseLineItemSlug?.trim() || DEFAULT_PROMPT_BASE_LINE_ITEM_SLUG,
		baseUnitAmount: Math.max(
			0,
			Math.trunc(params.baseUnitAmount ?? DEFAULT_PROMPT_BASE_UNIT_AMOUNT),
		),
		meteredLineItemName:
			params.meteredLineItemName?.trim() || DEFAULT_PROMPT_METERED_LINE_ITEM_NAME,
		meteredLineItemSlug:
			params.meteredLineItemSlug?.trim() || DEFAULT_PROMPT_METERED_LINE_ITEM_SLUG,
		meterSlug: params.meterSlug?.trim() || DEFAULT_PROMPT_METER_SLUG,
		meteredUnitAmount: Math.max(
			0,
			Number(params.meteredUnitAmount ?? DEFAULT_PROMPT_METERED_UNIT_AMOUNT),
		),
		currency: (params.currency?.trim() || DEFAULT_GOLD_CURRENCY).toUpperCase(),
		interval: params.interval ?? "month",
		intervalCount: Math.max(1, Math.trunc(params.intervalCount ?? 1)),
	};
}

function validateFlatRatePlanRequest(
	request: CreateSalableFlatRatePlanResult["request"],
): string[] {
	const notes: string[] = [];

	if (!request.productId) notes.push("Provide a productId.");
	if (!request.planName) notes.push("Provide a planName.");
	if (request.entitlementIds.length === 0) {
		notes.push("Provide at least one entitlement ID to attach to the plan.");
	}
	if (!request.lineItemName) notes.push("Provide a lineItemName.");
	if (!/^[a-z0-9_]+$/.test(request.lineItemSlug)) {
		notes.push("lineItemSlug must use lowercase letters, numbers, and underscores.");
	}
	if (request.unitAmount < 0) notes.push("unitAmount must be zero or greater.");
	if (!/^[A-Z]{3}$/.test(request.currency)) {
		notes.push("currency must be a three-letter uppercase currency code such as USD.");
	}

	return notes;
}

function validateMeteredPromptPlanRequest(
	request: CreateSalableMeteredPromptPlanResult["request"],
): string[] {
	const notes = validateFlatRatePlanRequest({
		productId: request.productId,
		planName: request.planName,
		entitlementIds: request.entitlementIds,
		lineItemName: request.baseLineItemName,
		lineItemSlug: request.baseLineItemSlug,
		unitAmount: request.baseUnitAmount,
		currency: request.currency,
		interval: request.interval,
		intervalCount: request.intervalCount,
	});

	if (!request.meteredLineItemName) notes.push("Provide a meteredLineItemName.");
	if (!/^[a-z0-9_]+$/.test(request.meteredLineItemSlug)) {
		notes.push("meteredLineItemSlug must use lowercase letters, numbers, and underscores.");
	}
	if (!/^[a-z0-9_]+$/.test(request.meterSlug)) {
		notes.push("meterSlug must use lowercase letters, numbers, and underscores.");
	}
	if (request.meteredUnitAmount < 0) notes.push("meteredUnitAmount must be zero or greater.");

	return notes;
}

function isValidEntitlementName(name: string): boolean {
	return /^[a-z_]+$/.test(name) && name.length > 0;
}

function createMockProduct(name: string, isActive: boolean): SalableProduct {
	const product: SalableProduct = {
		id: `prod_mock_${slugify(name)}`,
		organisation: "org_mock_salable",
		name,
		isActive,
		archivedAt: null,
		createdAt: new Date().toISOString(),
		updatedAt: new Date().toISOString(),
		plans: { type: "list", data: [], hasMore: false, path: "/api/plans" },
	};
	mockProducts.push(product);
	return product;
}

function createMockEntitlement(name: string): SalableEntitlement {
	const entitlement: SalableEntitlement = {
		id: `ent_mock_${slugify(name)}`,
		organisation: "org_mock_salable",
		name,
		createdAt: new Date().toISOString(),
		updatedAt: new Date().toISOString(),
	};
	mockEntitlements.push(entitlement);
	return entitlement;
}

function saveMockFlatRatePlan(
	request: CreateSalableFlatRatePlanResult["request"],
): SalablePlan {
	const entitlements = mockEntitlements.filter((entitlement) =>
		request.entitlementIds.includes(entitlement.id),
	);
	const plan: SalablePlan = {
		id: `plan_mock_${slugify(request.planName)}`,
		organisation: "org_mock_salable",
		name: request.planName,
		isActive: true,
		productId: request.productId,
		tierTagId: null,
		trialPeriodDays: null,
		archivedAt: null,
		createdAt: new Date().toISOString(),
		updatedAt: new Date().toISOString(),
		entitlements: {
			type: "list",
			data: entitlements,
			hasMore: false,
			path: "/api/entitlements",
		},
		lineItems: {
			type: "list",
			hasMore: false,
			path: "/api/line-items",
			data: [
				{
					id: `li_mock_${slugify(request.lineItemSlug)}`,
					organisation: "org_mock_salable",
					name: request.lineItemName,
					slug: request.lineItemSlug,
					stripeProductId: `stripe_prod_mock_${slugify(request.lineItemSlug)}`,
					meterId: null,
					nickname: request.lineItemName,
					priceType: "flat_rate",
					intervalType: "recurring",
					billingScheme: "flat_rate",
					tiersMode: null,
					minQuantity: 1,
					maxQuantity: 1,
					isActive: true,
					planId: `plan_mock_${slugify(request.planName)}`,
					allowChangingQuantity: false,
					archivedAt: null,
					unitLabel: null,
					createdAt: new Date().toISOString(),
					updatedAt: new Date().toISOString(),
					prices: {
						type: "list",
						hasMore: false,
						path: "/api/prices",
						data: [
							{
								id: `price_mock_${slugify(request.lineItemSlug)}`,
								organisation: "org_mock_salable",
								stripePriceId: `stripe_price_mock_${slugify(request.lineItemSlug)}`,
								interval: request.interval,
								intervalCount: request.intervalCount,
								lineItemId: `li_mock_${slugify(request.lineItemSlug)}`,
								archivedAt: null,
								createdAt: new Date().toISOString(),
								updatedAt: new Date().toISOString(),
								currencyOptions: {
									type: "list",
									hasMore: false,
									path: "/api/currency-options",
									data: [
										{
											id: `co_mock_${slugify(request.currency)}`,
											organisation: "org_mock_salable",
											currency: request.currency,
											unitAmount: request.unitAmount,
											priceId: `price_mock_${slugify(request.lineItemSlug)}`,
											isDefault: true,
											createdAt: new Date().toISOString(),
											updatedAt: new Date().toISOString(),
										},
									],
								},
							},
						],
					},
				},
			],
		},
	};
	mockPlans.push(plan);
	const product = mockProducts.find((candidate) => candidate.id === request.productId);
	if (product?.plans) product.plans.data.push(plan);
	return plan;
}

function saveMockMeteredPromptPlan(
	request: CreateSalableMeteredPromptPlanResult["request"],
): SalablePlan {
	const plan = saveMockFlatRatePlan({
		productId: request.productId,
		planName: request.planName,
		entitlementIds: request.entitlementIds,
		lineItemName: request.baseLineItemName,
		lineItemSlug: request.baseLineItemSlug,
		unitAmount: request.baseUnitAmount,
		currency: request.currency,
		interval: request.interval,
		intervalCount: request.intervalCount,
	});
	plan.lineItems?.data.push({
		id: `li_mock_${slugify(request.meteredLineItemSlug)}`,
		organisation: "org_mock_salable",
		name: request.meteredLineItemName,
		slug: request.meteredLineItemSlug,
		stripeProductId: `stripe_prod_mock_${slugify(request.meteredLineItemSlug)}`,
		meterId: `meter_mock_${slugify(request.meterSlug)}`,
		nickname: request.meteredLineItemName,
		priceType: "metered",
		intervalType: "recurring",
		billingScheme: "per_unit",
		tiersMode: null,
		minQuantity: 1,
		maxQuantity: 1,
		isActive: true,
		planId: plan.id,
		allowChangingQuantity: false,
		archivedAt: null,
		unitLabel: "1,000 characters",
		createdAt: new Date().toISOString(),
		updatedAt: new Date().toISOString(),
		meter: {
			id: `meter_mock_${slugify(request.meterSlug)}`,
			slug: request.meterSlug,
			name: request.meteredLineItemName,
			stripeMeterId: `stripe_meter_mock_${slugify(request.meterSlug)}`,
			organisation: "org_mock_salable",
			createdAt: new Date().toISOString(),
			updatedAt: new Date().toISOString(),
		},
		prices: {
			type: "list",
			hasMore: false,
			path: "/api/prices",
			data: [
				{
					id: `price_mock_${slugify(request.meteredLineItemSlug)}`,
					organisation: "org_mock_salable",
					stripePriceId: `stripe_price_mock_${slugify(request.meteredLineItemSlug)}`,
					interval: request.interval,
					intervalCount: request.intervalCount,
					lineItemId: `li_mock_${slugify(request.meteredLineItemSlug)}`,
					archivedAt: null,
					createdAt: new Date().toISOString(),
					updatedAt: new Date().toISOString(),
					currencyOptions: {
						type: "list",
						hasMore: false,
						path: "/api/currency-options",
						data: [
							{
								id: `co_mock_${slugify(request.currency)}_metered`,
								organisation: "org_mock_salable",
								currency: request.currency,
								unitAmount: request.meteredUnitAmount,
								priceId: `price_mock_${slugify(request.meteredLineItemSlug)}`,
								isDefault: true,
								createdAt: new Date().toISOString(),
								updatedAt: new Date().toISOString(),
							},
						],
					},
				},
			],
		},
	});

	return plan;
}

function meteredCheckoutGuide(
	plan: PlanSummary | null,
	userId: string | null,
	workspaceId: string | null,
): SetupSalableMeteredPromptDemoResult["checkoutGuide"] {
	return {
		ready: Boolean(plan && workspaceId),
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
				userId: userId ?? "<current Notion user ID visible to the Custom Agent>",
				workspaceId,
			},
		},
	};
}

function meteredSetupResult(params: {
	source: "mock" | "salable_api";
	initiatingAction: InitiatingActionSummary;
	warnings: string[];
	notes: string[];
	product: ProductSummary | null;
	accessEntitlement: SalableEntitlement | null;
	meteringEntitlement: SalableEntitlement | null;
	plan: PlanSummary | null;
	steps: SetupSalableMeteredPromptDemoResult["steps"];
}): SetupSalableMeteredPromptDemoResult {
	return {
		created: params.steps.some((step) => step.created),
		source: params.source,
		initiatingAction: params.initiatingAction,
		warnings: params.warnings,
		notes: params.notes,
		product: params.product,
		accessEntitlement: params.accessEntitlement,
		meteringEntitlement: params.meteringEntitlement,
		plan: params.plan,
		checkoutGuide: meteredCheckoutGuide(
			params.plan,
			params.initiatingAction.userId,
			params.initiatingAction.workspaceId,
		),
		steps: params.steps,
	};
}

function goldCheckoutGuide(
	plan: PlanSummary | null,
	userId: string | null,
	workspaceId: string | null,
): SetupSalableGoldTierDemoResult["checkoutGuide"] {
	return {
		ready: Boolean(plan && workspaceId),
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
				userId: userId ?? "<current Notion user ID visible to the Custom Agent>",
				workspaceId,
			},
		},
	};
}

function blockedProduct(
	source: "mock" | "salable_api",
	initiatingAction: InitiatingActionSummary,
	warnings: string[],
): CreateSalableProductResult {
	return {
		created: false,
		source,
		initiatingAction,
		warnings: [
			...warnings,
			`Missing required initiating action context: ${initiatingAction.missingRequirements.join(", ")}.`,
		],
		notes: ["Product creation is blocked until userId and workspaceId are supplied."],
		product: null,
	};
}

function blockedEntitlement(
	source: "mock" | "salable_api",
	initiatingAction: InitiatingActionSummary,
	warnings: string[],
): CreateSalableEntitlementResult {
	return {
		created: false,
		source,
		initiatingAction,
		warnings: [
			...warnings,
			`Missing required initiating action context: ${initiatingAction.missingRequirements.join(", ")}.`,
		],
		notes: ["Entitlement creation is blocked until userId and workspaceId are supplied."],
		entitlement: null,
	};
}

function blockedPlan(
	source: "mock" | "salable_api",
	initiatingAction: InitiatingActionSummary,
	warnings: string[],
	request: CreateSalableFlatRatePlanResult["request"],
): CreateSalableFlatRatePlanResult {
	return {
		created: false,
		source,
		initiatingAction,
		warnings: [
			...warnings,
			`Missing required initiating action context: ${initiatingAction.missingRequirements.join(", ")}.`,
		],
		notes: ["Plan creation is blocked until userId and workspaceId are supplied."],
		plan: null,
		request,
	};
}

function blockedMeteredPlan(
	source: "mock" | "salable_api",
	initiatingAction: InitiatingActionSummary,
	warnings: string[],
	request: CreateSalableMeteredPromptPlanResult["request"],
): CreateSalableMeteredPromptPlanResult {
	return {
		created: false,
		source,
		initiatingAction,
		warnings: [
			...warnings,
			`Missing required initiating action context: ${initiatingAction.missingRequirements.join(", ")}.`,
		],
		notes: ["Metered prompt Plan creation is blocked until userId and workspaceId are supplied."],
		plan: null,
		request,
	};
}

function blockedGoldSetup(
	source: "mock" | "salable_api",
	initiatingAction: InitiatingActionSummary,
	warnings: string[],
): SetupSalableGoldTierDemoResult {
	return {
		created: false,
		source,
		initiatingAction,
		warnings: [
			...warnings,
			`Missing required initiating action context: ${initiatingAction.missingRequirements.join(", ")}.`,
		],
		notes: ["Gold Tier setup is blocked until userId and workspaceId are supplied."],
		product: null,
		entitlement: null,
		plan: null,
		checkoutGuide: goldCheckoutGuide(null, null, null),
		steps: [],
	};
}

function blockedMeteredSetup(
	source: "mock" | "salable_api",
	initiatingAction: InitiatingActionSummary,
	warnings: string[],
): SetupSalableMeteredPromptDemoResult {
	return {
		created: false,
		source,
		initiatingAction,
		warnings: [
			...warnings,
			`Missing required initiating action context: ${initiatingAction.missingRequirements.join(", ")}.`,
		],
		notes: ["Metered prompt demo setup is blocked until userId and workspaceId are supplied."],
		product: null,
		accessEntitlement: null,
		meteringEntitlement: null,
		plan: null,
		checkoutGuide: meteredCheckoutGuide(null, null, null),
		steps: [],
	};
}

function slugify(value: string): string {
	return (
		value.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "") ||
		"item"
	);
}

import type { InitiatingActionSummary } from "../notion/initiating-action.js";

export type SalableSource = "salable_api" | "mock";

export type SalableList<T> = {
	type: "list";
	data: T[];
	nextCursor?: string | null;
	previousCursor?: string | null;
	hasMore: boolean;
	path?: string;
	filterOptions?: unknown;
};

export type SalableObject<T> = {
	type: "object";
	data: T;
};

export type SalableProductSettings = {
	id: string;
	organisation: string;
	successUrl: string | null;
	cancelUrl: string | null;
	allowPromoCodes: boolean;
	automaticTax: boolean;
	collectBillingAddress: boolean;
	collectShippingAddress: boolean;
	cardPrefillPreference: "none" | "always" | "choice";
	pastDueEntitlements: boolean;
	productId: string | null;
	createdAt: string;
	updatedAt: string;
};

export type SalableProduct = {
	id: string;
	organisation: string;
	name: string;
	isActive: boolean;
	archivedAt: string | null;
	createdAt: string;
	updatedAt: string;
	plans?: SalableList<SalablePlan>;
	settings?: SalableProductSettings;
};

export type SalableTierTag = {
	id: string;
	name: string;
	organisation: string;
	createdAt: string;
	updatedAt: string;
};

export type SalableEntitlement = {
	id: string;
	organisation: string;
	name: string;
	createdAt: string;
	updatedAt: string;
};

export type SalableMeter = {
	id: string;
	slug: string;
	name: string;
	stripeMeterId: string;
	organisation: string;
	createdAt: string;
	updatedAt: string;
};

export type SalableCurrencyOption = {
	id: string;
	organisation: string;
	currency: string;
	unitAmount: number | null;
	priceId: string;
	isDefault: boolean;
	createdAt: string;
	updatedAt: string;
	tiers?: SalableList<SalableTier>;
};

export type SalableTier = {
	id: string;
	organisation: string;
	upTo: string;
	flatAmount: number | null;
	unitAmount: number;
	currencyOptionId: string;
	createdAt: string;
	updatedAt: string;
};

export type SalablePrice = {
	id: string;
	organisation: string;
	stripePriceId: string;
	interval: "day" | "week" | "month" | "year" | null;
	intervalCount: number | null;
	lineItemId: string;
	archivedAt: string | null;
	createdAt: string;
	updatedAt: string;
	currencyOptions?: SalableList<SalableCurrencyOption>;
};

export type SalableLineItem = {
	id: string;
	organisation: string;
	name: string;
	slug: string;
	stripeProductId: string;
	meterId: string | null;
	nickname: string;
	priceType: "metered" | "per_seat" | "flat_rate";
	intervalType: "one_off" | "recurring";
	billingScheme: "fixed" | "per_unit" | "tiered" | "flat_rate";
	tiersMode: "graduated" | "volume" | null;
	minQuantity: number;
	maxQuantity: number;
	isActive: boolean;
	planId: string;
	allowChangingQuantity: boolean;
	archivedAt: string | null;
	unitLabel: string | null;
	createdAt: string;
	updatedAt: string;
	meter?: SalableMeter | null;
	prices?: SalableList<SalablePrice>;
};

export type SalablePlan = {
	id: string;
	organisation: string;
	name: string;
	isActive: boolean;
	productId: string;
	tierTagId: string | null;
	trialPeriodDays: number | null;
	archivedAt: string | null;
	createdAt: string;
	updatedAt: string;
	product?: Pick<SalableProduct, "id" | "name" | "archivedAt"> | SalableProduct;
	tierTag?: SalableTierTag | null;
	entitlements?: SalableList<SalableEntitlement>;
	lineItems?: SalableList<SalableLineItem>;
	subscriptionPlans?: SalableList<SalableSubscriptionPlan>;
};

export type SalableOwner = {
	id: string;
	organisation: string;
	value: string;
	stripeCustomerId: string | null;
	emailAddress: string | null;
	createdAt: string;
	updatedAt: string;
};

export type SalableSubscriptionStatus = string;

export type SalableSubscription = {
	id: string;
	organisation: string;
	stripeSubscriptionId: string | null;
	ownerId: string;
	status: SalableSubscriptionStatus;
	customerId: string | null;
	interval: "day" | "week" | "month" | "year" | null;
	intervalCount: number | null;
	currencyShortCode: string | null;
	cancelAtPeriodEnd: boolean;
	isPerpetual: boolean;
	isSalableOnly: boolean;
	startDate: string;
	cancelledAt: string | null;
	createdAt: string;
	updatedAt: string;
	owner?: SalableOwner | null;
	subscriptionPlans?: SalableList<SalableSubscriptionPlan>;
};

export type SalableSubscriptionPlan = {
	id: string;
	organisation: string;
	ownerId: string;
	groupId: string | null;
	subscriptionId: string;
	planId: string | null;
	seats: number;
	status: "active" | "inactive" | string;
	createdAt: string;
	updatedAt: string;
	plan?: SalablePlan | null;
	subscription?: SalableSubscription | null;
};

export type SalableCheckoutResponse = {
	url: string;
};

export type SalableEntitlementCheckItem = {
	type: string;
	value: string;
	expiryDate: string | null;
};

export type SalableEntitlementCheckData = {
	entitlements: SalableEntitlementCheckItem[];
	signature: string;
	[key: string]: unknown;
};

export type SalableConnectionResult = {
	configured: boolean;
	source: SalableSource;
	ok: boolean;
	probe: {
		endpoint: string;
		status: number | null;
		count: number | null;
		hasMore: boolean | null;
	};
	notes: string[];
};

export type ProductSummary = {
	id: string;
	organisation: string;
	name: string;
	isActive: boolean;
	archivedAt: string | null;
	createdAt: string;
	updatedAt: string;
	planCount: number | null;
};

export type PlanSummary = {
	id: string;
	organisation: string;
	name: string;
	isActive: boolean;
	productId: string;
	productName: string | null;
	tierTag: string | null;
	trialPeriodDays: number | null;
	archivedAt: string | null;
	createdAt: string;
	updatedAt: string;
	entitlements: string[];
	lineItems: LineItemSummary[];
};

export type LineItemSummary = {
	id: string;
	name: string;
	slug: string;
	priceType: string;
	intervalType: string;
	billingScheme: string;
	minQuantity: number;
	maxQuantity: number;
	isActive: boolean;
	prices: PriceSummary[];
};

export type PriceSummary = {
	id: string;
	stripePriceId: string;
	interval: string | null;
	intervalCount: number | null;
	currencies: CurrencyOptionSummary[];
};

export type CurrencyOptionSummary = {
	currency: string;
	unitAmount: number | null;
	isDefault: boolean;
};

export type SubscriptionSummary = {
	id: string;
	status: string;
	ownerId: string;
	ownerValue: string | null;
	customerId: string | null;
	stripeSubscriptionId: string | null;
	interval: string | null;
	intervalCount: number | null;
	currency: string | null;
	cancelAtPeriodEnd: boolean;
	isPerpetual: boolean;
	isSalableOnly: boolean;
	startDate: string;
	cancelledAt: string | null;
	createdAt: string;
	updatedAt: string;
	planIds: string[];
};

export type ListSalableProductsResult = {
	source: SalableSource;
	count: number;
	hasMore: boolean;
	nextCursor: string | null;
	products: ProductSummary[];
};

export type ListSalablePlansResult = {
	source: SalableSource;
	count: number;
	hasMore: boolean;
	nextCursor: string | null;
	plans: PlanSummary[];
};

export type GetSalablePlanResult = {
	found: boolean;
	source: SalableSource;
	plan: PlanSummary | null;
	notes: string[];
};

export type CheckSalableEntitlementsResult = {
	source: SalableSource;
	granteeId: string;
	owner: string | null;
	found: boolean;
	count: number;
	entitlements: SalableEntitlementCheckItem[];
	signaturePresent: boolean;
	notes: string[];
};

export type ListSalableSubscriptionsResult = {
	source: SalableSource;
	count: number;
	hasMore: boolean;
	nextCursor: string | null;
	subscriptions: SubscriptionSummary[];
};

export type CreateSalableQuickCheckoutLinkResult = {
	created: boolean;
	source: SalableSource;
	planId: string;
	owner: string;
	grantee: string | null;
	interval: string | null;
	intervalCount: number | null;
	currency: string | null;
	checkoutUrl: string | null;
	plan: PlanSummary | null;
	initiatingAction: InitiatingActionSummary;
	warnings: string[];
	notes: string[];
};

export type SalableDemoProductResult = {
	tool: "salable-demo-product";
	source: SalableSource;
	checkedEntitlement: "gold_tier_access";
	workspaceIdentity: {
		available: boolean;
		workspaceId: string | null;
		botId: string | null;
	};
	granteeId: string | null;
	owner: string | null;
	state: "gold" | "basic" | "workspace_unavailable" | "entitlement_check_failed";
	licensed: boolean;
	message: string;
	entitlementCheck: CheckSalableEntitlementsResult | null;
	matchingEntitlements: SalableEntitlementCheckItem[];
	existingGoldEntitlement: {
		found: boolean;
		ids: string[];
	};
	matchingPlans: PlanSummary[];
	setupGuide: {
		productName: string;
		planName: string;
		entitlementName: "gold_tier_access";
		lineItemName: string;
		recommendedCurrency: string;
		recommendedInterval: "month";
		steps: string[];
	};
	checkoutGuide: {
		ready: boolean;
		tool: "createSalableQuickCheckoutLink";
		input: {
			planId: string | null;
			owner: string | null;
			grantee: string | null;
			interval: "month";
			intervalCount: 1;
			currency: "USD";
			successUrl: null;
			cancelUrl: null;
			email: null;
			quantityLineItemSlug: null;
			quantity: null;
			initiatingActionContext: {
				userId: string;
				workspaceId: string | null;
			};
		};
	};
	notes: string[];
};

export type CatalogWriteAudit = {
	created: boolean;
	source: SalableSource;
	initiatingAction: InitiatingActionSummary;
	warnings: string[];
	notes: string[];
};

export type CreateSalableProductResult = CatalogWriteAudit & {
	product: ProductSummary | null;
};

export type CreateSalableEntitlementResult = CatalogWriteAudit & {
	entitlement: SalableEntitlement | null;
};

export type CreateSalableFlatRatePlanResult = CatalogWriteAudit & {
	plan: PlanSummary | null;
	request: {
		productId: string;
		planName: string;
		entitlementIds: string[];
		lineItemName: string;
		lineItemSlug: string;
		unitAmount: number;
		currency: string;
		interval: "month" | "year" | "week" | "day";
		intervalCount: number;
	};
};

export type CreateSalableMeteredPromptPlanResult = CatalogWriteAudit & {
	plan: PlanSummary | null;
	request: {
		productId: string;
		planName: string;
		entitlementIds: string[];
		baseLineItemName: string;
		baseLineItemSlug: string;
		baseUnitAmount: number;
		meteredLineItemName: string;
		meteredLineItemSlug: string;
		meterSlug: string;
		meteredUnitAmount: number;
		currency: string;
		interval: "month" | "year" | "week" | "day";
		intervalCount: number;
	};
};

export type SetupSalableGoldTierDemoResult = CatalogWriteAudit & {
	product: ProductSummary | null;
	entitlement: SalableEntitlement | null;
	plan: PlanSummary | null;
	checkoutGuide: SalableDemoProductResult["checkoutGuide"];
	steps: Array<{
		name: string;
		created: boolean;
		id: string | null;
	}>;
};

export type SetupSalableMeteredPromptDemoResult = CatalogWriteAudit & {
	product: ProductSummary | null;
	accessEntitlement: SalableEntitlement | null;
	meteringEntitlement: SalableEntitlement | null;
	plan: PlanSummary | null;
	checkoutGuide: {
		ready: boolean;
		tool: "createSalableQuickCheckoutLink";
		input: {
			planId: string | null;
			owner: string | null;
			grantee: string | null;
			interval: "month";
			intervalCount: 1;
			currency: "USD";
			successUrl: null;
			cancelUrl: null;
			email: null;
			quantityLineItemSlug: null;
			quantity: null;
			initiatingActionContext: {
				userId: string;
				workspaceId: string | null;
			};
		};
	};
	steps: Array<{
		name: string;
		created: boolean;
		id: string | null;
	}>;
};

export type RecordSalableUsageResult = CatalogWriteAudit & {
	recorded: boolean;
	dryRun: boolean;
	owner: string;
	meterSlug: string;
	increment: number;
	idempotencyKey: string | null;
};

export type SalablePromptUsageResult = {
	source: SalableSource;
	owner: string | null;
	meterSlug: string;
	status: string;
	count: number;
	hasMore: boolean;
	usageRecords: unknown[];
	notes: string[];
};

export type SalableMeteredPromptDemoResult = CatalogWriteAudit & {
	tool: "salable-metered-prompt-demo";
	checkedEntitlement: "metered_prompt_access";
	workspaceIdentity: {
		available: boolean;
		workspaceId: string | null;
		botId: string | null;
	};
	owner: string | null;
	granteeId: string | null;
	meterSlug: "prompt_character_blocks";
	state: "metered" | "basic" | "workspace_unavailable" | "entitlement_check_failed" | "usage_record_failed";
	licensed: boolean;
	dryRun: boolean;
	characterCount: number;
	billingUnitSize: 1000;
	billedUnits: number;
	idempotencyKey: string | null;
	entitlementCheck: CheckSalableEntitlementsResult | null;
	usage: SalablePromptUsageResult | null;
	setupGuide: {
		productName: string;
		planName: string;
		accessEntitlementName: "metered_prompt_access";
		meteringEntitlementName: "prompt_usage_metering";
		baseLineItemName: string;
		meteredLineItemName: string;
		meterSlug: "prompt_character_blocks";
		steps: string[];
	};
	checkoutGuide: SetupSalableMeteredPromptDemoResult["checkoutGuide"];
};

export type SubscriptionLifecycleAction =
	| "cancel_now"
	| "disable_auto_renew"
	| "enable_auto_renew";

export type SalableSubscriptionLifecycleResult = CatalogWriteAudit & {
	action: SubscriptionLifecycleAction;
	subscriptionId: string;
	confirmationRequired: string;
	before: SubscriptionSummary | null;
	after: SubscriptionSummary | null;
};

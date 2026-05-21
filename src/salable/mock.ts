import type {
	SalableCheckoutResponse,
	SalableEntitlement,
	SalableEntitlementCheckData,
	SalableList,
	SalablePlan,
	SalableProduct,
	SalableSubscription,
} from "./types.js";

const now = "2026-05-20T00:00:00.000Z";
const nextMonth = "2026-06-20T00:00:00.000Z";

export const mockEntitlements: SalableEntitlement[] = [
	{
		id: "ent_mock_export_pdf",
		organisation: "org_mock_salable",
		name: "export_pdf",
		createdAt: now,
		updatedAt: now,
	},
	{
		id: "ent_mock_advanced_analytics",
		organisation: "org_mock_salable",
		name: "advanced_analytics",
		createdAt: now,
		updatedAt: now,
	},
];

export const mockProducts: SalableProduct[] = [
	{
		id: "prod_mock_salable",
		organisation: "org_mock_salable",
		name: "Mock SaaS Platform",
		isActive: true,
		archivedAt: null,
		createdAt: now,
		updatedAt: now,
		plans: {
			type: "list",
			data: [],
			hasMore: false,
			path: "/api/plans?productId=prod_mock_salable",
		},
		settings: {
			id: "settings_mock_salable",
			organisation: "org_mock_salable",
			successUrl: "https://example.com/success",
			cancelUrl: "https://example.com/cancel",
			allowPromoCodes: true,
			automaticTax: false,
			collectBillingAddress: true,
			collectShippingAddress: false,
			cardPrefillPreference: "choice",
			pastDueEntitlements: true,
			productId: "prod_mock_salable",
			createdAt: now,
			updatedAt: now,
		},
	},
];

export const mockPlans: SalablePlan[] = [
	{
		id: "plan_mock_pro_monthly",
		organisation: "org_mock_salable",
		name: "Pro Monthly",
		isActive: true,
		productId: "prod_mock_salable",
		tierTagId: "tier_mock_core",
		trialPeriodDays: 14,
		archivedAt: null,
		createdAt: now,
		updatedAt: now,
		product: {
			id: "prod_mock_salable",
			name: "Mock SaaS Platform",
			archivedAt: null,
		},
		tierTag: {
			id: "tier_mock_core",
			name: "core",
			organisation: "org_mock_salable",
			createdAt: now,
			updatedAt: now,
		},
		entitlements: {
			type: "list",
			data: mockEntitlements,
			hasMore: false,
			path: "/api/entitlements?planId=plan_mock_pro_monthly",
		},
		lineItems: {
			type: "list",
			hasMore: false,
			path: "/api/line-items?planId=plan_mock_pro_monthly",
			data: [
				{
					id: "li_mock_base_subscription",
					organisation: "org_mock_salable",
					name: "Base Subscription",
					slug: "base_subscription",
					stripeProductId: "stripe_prod_mock_base",
					meterId: null,
					nickname: "Base Subscription",
					priceType: "flat_rate",
					intervalType: "recurring",
					billingScheme: "per_unit",
					tiersMode: null,
					minQuantity: 1,
					maxQuantity: 1,
					isActive: true,
					planId: "plan_mock_pro_monthly",
					allowChangingQuantity: false,
					archivedAt: null,
					unitLabel: null,
					createdAt: now,
					updatedAt: now,
					meter: null,
					prices: {
						type: "list",
						hasMore: false,
						path: "/api/prices?lineItemId=li_mock_base_subscription",
						data: [
							{
								id: "price_mock_monthly",
								organisation: "org_mock_salable",
								stripePriceId: "stripe_price_mock_monthly",
								interval: "month",
								intervalCount: 1,
								lineItemId: "li_mock_base_subscription",
								archivedAt: null,
								createdAt: now,
								updatedAt: now,
								currencyOptions: {
									type: "list",
									hasMore: false,
									path: "/api/currency-options?priceId=price_mock_monthly",
									data: [
										{
											id: "co_mock_usd",
											organisation: "org_mock_salable",
											currency: "USD",
											unitAmount: 4900,
											priceId: "price_mock_monthly",
											isDefault: true,
											createdAt: now,
											updatedAt: now,
											tiers: {
												type: "list",
												data: [],
												hasMore: false,
												path: "/api/tiers?currencyOptionId=co_mock_usd",
											},
										},
									],
								},
							},
						],
					},
				},
			],
		},
	},
];

mockProducts[0].plans = {
	type: "list",
	data: mockPlans,
	hasMore: false,
	path: "/api/plans?productId=prod_mock_salable",
};

export const mockSubscriptions: SalableSubscription[] = [
	{
		id: "sub_mock_demo",
		organisation: "org_mock_salable",
		stripeSubscriptionId: "stripe_sub_mock_demo",
		ownerId: "owner_mock_demo",
		status: "active",
		customerId: "cus_mock_demo",
		interval: "month",
		intervalCount: 1,
		currencyShortCode: "USD",
		cancelAtPeriodEnd: false,
		isPerpetual: false,
		isSalableOnly: false,
		startDate: now,
		cancelledAt: null,
		createdAt: now,
		updatedAt: now,
		owner: {
			id: "owner_mock_demo",
			organisation: "org_mock_salable",
			value: "owner_demo_001",
			stripeCustomerId: "cus_mock_demo",
			emailAddress: "demo@example.com",
			createdAt: now,
			updatedAt: now,
		},
		subscriptionPlans: {
			type: "list",
			data: [
				{
					id: "sp_mock_demo",
					organisation: "org_mock_salable",
					ownerId: "owner_mock_demo",
					groupId: "grp_mock_demo",
					subscriptionId: "sub_mock_demo",
					planId: "plan_mock_pro_monthly",
					seats: 1,
					status: "active",
					createdAt: now,
					updatedAt: now,
					plan: mockPlans[0],
				},
			],
			hasMore: false,
			path: "/api/subscription-plans?subscriptionId=sub_mock_demo",
		},
	},
];

export function mockList<T>(data: T[], limit?: number | null): SalableList<T> {
	const safeLimit = Math.max(1, Math.min(limit ?? data.length, 100));
	return {
		type: "list",
		data: data.slice(0, safeLimit),
		hasMore: data.length > safeLimit,
		nextCursor: data.length > safeLimit ? "mock_next" : null,
		previousCursor: null,
	};
}

export function mockEntitlementCheck(
	granteeId: string,
	owner?: string | null,
): SalableEntitlementCheckData | null {
	if (granteeId !== "grantee_demo_001" && granteeId !== "grantee_mock_demo") {
		return null;
	}

	if (owner && owner !== "owner_demo_001" && owner !== "owner_mock_demo") {
		return null;
	}

	return {
		entitlements: mockEntitlements.map((entitlement) => ({
			type: "entitlement",
			value: entitlement.name,
			expiryDate: nextMonth,
		})),
		signature: "mock_signature_not_for_verification",
	};
}

export function createMockCheckoutUrl(params: {
	planId: string;
	owner: string;
	grantee?: string | null;
}): SalableCheckoutResponse {
	const query = new URLSearchParams({
		planId: params.planId,
		owner: params.owner,
	});

	if (params.grantee) {
		query.set("grantee", params.grantee);
	}

	return {
		url: `https://checkout.salable.mock/session/mock_checkout?${query}`,
	};
}

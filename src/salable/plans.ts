import { shouldUseMockSalable, salableGet } from "./client.js";
import { mockList, mockPlans } from "./mock.js";
import type {
	CurrencyOptionSummary,
	GetSalablePlanResult,
	LineItemSummary,
	ListSalablePlansResult,
	PlanSummary,
	PriceSummary,
	SalableLineItem,
	SalableList,
	SalableObject,
	SalablePlan,
	SalablePrice,
} from "./types.js";

export async function listSalablePlans(params: {
	limit?: number | null;
	after?: string | null;
	productId?: string | null;
	search?: string | null;
	isActive?: boolean | null;
	includeArchived?: boolean | null;
	currency?: string | null;
	interval?: string | null;
	intervalCount?: number | null;
} = {}): Promise<SalableList<SalablePlan>> {
	if (shouldUseMockSalable()) {
		const plans = mockPlans.filter((plan) => {
			if (params.productId && plan.productId !== params.productId) {
				return false;
			}

			if (params.isActive != null && plan.isActive !== params.isActive) {
				return false;
			}

			if (params.search) {
				return plan.name.toLowerCase().includes(params.search.toLowerCase());
			}

			return true;
		});

		return mockList(plans, params.limit);
	}

	return salableGet<SalableList<SalablePlan>>("/api/plans", {
		limit: params.limit ?? undefined,
		after: params.after,
		productId: params.productId,
		search: params.search,
		isActive: params.isActive ?? undefined,
		includeArchived: params.includeArchived ? "true" : undefined,
		currency: params.currency,
		interval: params.interval,
		intervalCount: params.intervalCount ?? undefined,
		expand: ["entitlements", "lineItems", "product", "tierTag"],
	});
}

export async function retrieveSalablePlan(
	planId: string,
): Promise<SalablePlan | null> {
	const id = planId.trim();

	if (!id) {
		return null;
	}

	if (shouldUseMockSalable()) {
		return mockPlans.find((plan) => plan.id === id) ?? null;
	}

	const response = await salableGet<SalableObject<SalablePlan>>(
		`/api/plans/${encodeURIComponent(id)}`,
		{ expand: ["entitlements", "lineItems", "product", "tierTag"] },
	);

	return response.data;
}

export async function getSalablePlanResult(
	planId: string,
): Promise<GetSalablePlanResult> {
	const source = shouldUseMockSalable() ? "mock" : "salable_api";
	const plan = await retrieveSalablePlan(planId);

	return {
		found: Boolean(plan),
		source,
		plan: plan ? summarizePlan(plan) : null,
		notes: plan ? [] : [`No Salable plan found for ID ${planId}.`],
	};
}

export function summarizePlanList(
	page: SalableList<SalablePlan>,
	source: "salable_api" | "mock",
): ListSalablePlansResult {
	return {
		source,
		count: page.data.length,
		hasMore: page.hasMore,
		nextCursor: page.nextCursor ?? null,
		plans: page.data.map(summarizePlan),
	};
}

export function summarizePlan(plan: SalablePlan): PlanSummary {
	const productName =
		plan.product && "name" in plan.product ? plan.product.name : null;

	return {
		id: plan.id,
		organisation: plan.organisation,
		name: plan.name,
		isActive: plan.isActive,
		productId: plan.productId,
		productName,
		tierTag: plan.tierTag?.name ?? null,
		trialPeriodDays: plan.trialPeriodDays,
		archivedAt: plan.archivedAt,
		createdAt: plan.createdAt,
		updatedAt: plan.updatedAt,
		entitlements: plan.entitlements?.data.map((entitlement) => entitlement.name) ?? [],
		lineItems: plan.lineItems?.data.map(summarizeLineItem) ?? [],
	};
}

function summarizeLineItem(lineItem: SalableLineItem): LineItemSummary {
	return {
		id: lineItem.id,
		name: lineItem.name,
		slug: lineItem.slug,
		priceType: lineItem.priceType,
		intervalType: lineItem.intervalType,
		billingScheme: lineItem.billingScheme,
		minQuantity: lineItem.minQuantity,
		maxQuantity: lineItem.maxQuantity,
		isActive: lineItem.isActive,
		prices: lineItem.prices?.data.map(summarizePrice) ?? [],
	};
}

function summarizePrice(price: SalablePrice): PriceSummary {
	return {
		id: price.id,
		stripePriceId: price.stripePriceId,
		interval: price.interval,
		intervalCount: price.intervalCount,
		currencies: price.currencyOptions?.data.map(summarizeCurrencyOption) ?? [],
	};
}

function summarizeCurrencyOption(
	currency: { currency: string; unitAmount: number | null; isDefault: boolean },
): CurrencyOptionSummary {
	return {
		currency: currency.currency,
		unitAmount: currency.unitAmount,
		isDefault: currency.isDefault,
	};
}

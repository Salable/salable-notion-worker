import { shouldUseMockSalable, salableGet } from "./client.js";
import { mockList, mockSubscriptions } from "./mock.js";
import type {
	ListSalableSubscriptionsResult,
	SalableList,
	SalableObject,
	SalableSubscription,
	SubscriptionSummary,
} from "./types.js";

export async function listSalableSubscriptions(params: {
	limit?: number | null;
	after?: string | null;
	owner?: string | null;
	status?: string | null;
	search?: string | null;
	planId?: string | null;
} = {}): Promise<SalableList<SalableSubscription>> {
	if (shouldUseMockSalable()) {
		const subscriptions = mockSubscriptions.filter((subscription) => {
			if (params.owner && subscription.owner?.value !== params.owner) {
				return false;
			}

			if (params.status && subscription.status !== params.status) {
				return false;
			}

			if (
				params.planId &&
				!(subscription.subscriptionPlans?.data ?? []).some(
					(plan) => plan.planId === params.planId,
				)
			) {
				return false;
			}

			return true;
		});

		return mockList(subscriptions, params.limit);
	}

	return salableGet<SalableList<SalableSubscription>>("/api/subscriptions", {
		limit: params.limit ?? undefined,
		after: params.after,
		owner: params.owner,
		status: params.status,
		search: params.search,
		plans: params.planId ? [params.planId] : undefined,
		expand: ["owner", "subscriptionPlans"],
	});
}

export async function retrieveSalableSubscription(
	subscriptionId: string,
): Promise<SalableSubscription | null> {
	const id = subscriptionId.trim();

	if (!id) {
		return null;
	}

	if (shouldUseMockSalable()) {
		return mockSubscriptions.find((subscription) => subscription.id === id) ?? null;
	}

	const response = await salableGet<SalableObject<SalableSubscription>>(
		`/api/subscriptions/${encodeURIComponent(id)}`,
		{ expand: ["owner", "subscriptionPlans"] },
	);

	return response.data;
}

export function summarizeSubscriptionList(
	page: SalableList<SalableSubscription>,
	source: "salable_api" | "mock",
): ListSalableSubscriptionsResult {
	return {
		source,
		count: page.data.length,
		hasMore: page.hasMore,
		nextCursor: page.nextCursor ?? null,
		subscriptions: page.data.map(summarizeSubscription),
	};
}

export function summarizeSubscription(
	subscription: SalableSubscription,
): SubscriptionSummary {
	return {
		id: subscription.id,
		status: subscription.status,
		ownerId: subscription.ownerId,
		ownerValue: subscription.owner?.value ?? null,
		customerId: subscription.customerId,
		stripeSubscriptionId: subscription.stripeSubscriptionId,
		interval: subscription.interval,
		intervalCount: subscription.intervalCount,
		currency: subscription.currencyShortCode,
		cancelAtPeriodEnd: subscription.cancelAtPeriodEnd,
		isPerpetual: subscription.isPerpetual,
		isSalableOnly: subscription.isSalableOnly,
		startDate: subscription.startDate,
		cancelledAt: subscription.cancelledAt,
		createdAt: subscription.createdAt,
		updatedAt: subscription.updatedAt,
		planIds: (subscription.subscriptionPlans?.data ?? [])
			.map((plan) => plan.planId)
			.filter((planId): planId is string => Boolean(planId)),
	};
}

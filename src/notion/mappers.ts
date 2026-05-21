import * as Builder from "@notionhq/workers/builder";
import type { TextValue } from "@notionhq/workers/types";

import {
	ENTITLEMENT_PRIMARY_KEY,
	PLAN_PRIMARY_KEY,
	PRODUCT_PRIMARY_KEY,
	SUBSCRIPTION_PRIMARY_KEY,
} from "./schemas.js";
import { summarizePlan } from "../salable/plans.js";
import { summarizeSubscription } from "../salable/subscriptions.js";
import type {
	SalableEntitlement,
	SalablePlan,
	SalableProduct,
	SalableSubscription,
} from "../salable/types.js";

// Mappers keep Notion property construction out of Worker capability registration.
// They store compact summaries rather than full raw Salable payloads.
export function salableProductToProperties(product: SalableProduct) {
	return {
		Name: Builder.title(product.name),
		[PRODUCT_PRIMARY_KEY]: Builder.richText(product.id),
		Organisation: Builder.richText(product.organisation),
		Active: Builder.checkbox(product.isActive),
		"Archived At": optionalIsoDate(product.archivedAt),
		Created: optionalIsoDate(product.createdAt),
		Updated: optionalIsoDate(product.updatedAt),
		"Plan Count": Builder.number(product.plans?.data.length ?? 0),
	};
}

export function salablePlanToProperties(plan: SalablePlan) {
	const summary = summarizePlan(plan);

	return {
		Name: Builder.title(plan.name),
		[PLAN_PRIMARY_KEY]: Builder.richText(plan.id),
		Product: plan.productId ? [Builder.relation(plan.productId)] : [],
		"Product ID": Builder.richText(plan.productId),
		"Product Name": Builder.richText(summary.productName ?? ""),
		Organisation: Builder.richText(plan.organisation),
		Active: Builder.checkbox(plan.isActive),
		"Tier Tag": Builder.richText(summary.tierTag ?? ""),
		"Trial Period Days": Builder.number(plan.trialPeriodDays ?? 0),
		"Entitlements JSON": Builder.richText(compactJson(summary.entitlements)),
		"Line Items JSON": Builder.richText(compactJson(summary.lineItems)),
		"Archived At": optionalIsoDate(plan.archivedAt),
		Created: optionalIsoDate(plan.createdAt),
		Updated: optionalIsoDate(plan.updatedAt),
	};
}

export function salableEntitlementToProperties(
	entitlement: SalableEntitlement,
) {
	return {
		Name: Builder.title(entitlement.name),
		[ENTITLEMENT_PRIMARY_KEY]: Builder.richText(entitlement.id),
		Organisation: Builder.richText(entitlement.organisation),
		Created: optionalIsoDate(entitlement.createdAt),
		Updated: optionalIsoDate(entitlement.updatedAt),
	};
}

export function salableSubscriptionToProperties(
	subscription: SalableSubscription,
) {
	const summary = summarizeSubscription(subscription);

	return {
		Name: Builder.title(subscriptionDisplayName(subscription)),
		[SUBSCRIPTION_PRIMARY_KEY]: Builder.richText(subscription.id),
		Organisation: Builder.richText(subscription.organisation),
		Status: Builder.richText(subscription.status),
		"Owner ID": Builder.richText(subscription.ownerId),
		"Owner Value": Builder.richText(summary.ownerValue ?? ""),
		"Customer ID": Builder.richText(subscription.customerId ?? ""),
		"Stripe Subscription ID": Builder.richText(
			subscription.stripeSubscriptionId ?? "",
		),
		Currency: Builder.richText(subscription.currencyShortCode ?? ""),
		Interval: Builder.richText(subscription.interval ?? ""),
		"Interval Count": Builder.number(subscription.intervalCount ?? 0),
		"Cancel At Period End": Builder.checkbox(subscription.cancelAtPeriodEnd),
		"Is Perpetual": Builder.checkbox(subscription.isPerpetual),
		"Is Salable Only": Builder.checkbox(subscription.isSalableOnly),
		"Plan IDs JSON": Builder.richText(compactJson(summary.planIds)),
		"Start Date": optionalIsoDate(subscription.startDate),
		"Cancelled At": optionalIsoDate(subscription.cancelledAt),
		Created: optionalIsoDate(subscription.createdAt),
		Updated: optionalIsoDate(subscription.updatedAt),
	};
}

function subscriptionDisplayName(subscription: SalableSubscription): string {
	const owner = subscription.owner?.value ?? subscription.ownerId;
	return `${subscription.status} subscription ${subscription.id} for ${owner}`;
}

function optionalIsoDate(value: string | null | undefined): TextValue {
	return value ? Builder.date(value.slice(0, 10)) : [];
}

function compactJson(value: unknown): string {
	const serialized = JSON.stringify(value);
	const maxLength = 1800;

	if (serialized.length <= maxLength) {
		return serialized;
	}

	return `${serialized.slice(0, maxLength)}...`;
}

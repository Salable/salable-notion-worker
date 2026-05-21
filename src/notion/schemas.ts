import * as Schema from "@notionhq/workers/schema";
import type { Schema as SyncSchema } from "@notionhq/workers/schema";

// Sync schemas define compact Notion-managed databases. Salable object IDs are the
// primary keys so relations and repeated sync runs remain stable.
export const PRODUCT_SYNC_KEY = "salableProductsBackfill" as const;
export const PLAN_SYNC_KEY = "salablePlansBackfill" as const;
export const ENTITLEMENT_SYNC_KEY = "salableEntitlementsBackfill" as const;
export const SUBSCRIPTION_SYNC_KEY = "salableSubscriptionsBackfill" as const;

export const PRODUCT_PRIMARY_KEY = "Product ID" as const;
export const PLAN_PRIMARY_KEY = "Plan ID" as const;
export const ENTITLEMENT_PRIMARY_KEY = "Entitlement ID" as const;
export const SUBSCRIPTION_PRIMARY_KEY = "Subscription ID" as const;

export const productSchema = {
	defaultName: "Salable Products",
	properties: {
		Name: Schema.title(),
		[PRODUCT_PRIMARY_KEY]: Schema.richText(),
		Organisation: Schema.richText(),
		Active: Schema.checkbox(),
		"Archived At": Schema.date(),
		Created: Schema.date(),
		Updated: Schema.date(),
		"Plan Count": Schema.number(),
	},
} satisfies SyncSchema<typeof PRODUCT_PRIMARY_KEY>;

export const planSchema = {
	defaultName: "Salable Plans",
	properties: {
		Name: Schema.title(),
		[PLAN_PRIMARY_KEY]: Schema.richText(),
		Product: Schema.relation(PRODUCT_SYNC_KEY),
		"Product ID": Schema.richText(),
		"Product Name": Schema.richText(),
		Organisation: Schema.richText(),
		Active: Schema.checkbox(),
		"Tier Tag": Schema.richText(),
		"Trial Period Days": Schema.number(),
		"Entitlements JSON": Schema.richText(),
		"Line Items JSON": Schema.richText(),
		"Archived At": Schema.date(),
		Created: Schema.date(),
		Updated: Schema.date(),
	},
} satisfies SyncSchema<typeof PLAN_PRIMARY_KEY>;

export const entitlementSchema = {
	defaultName: "Salable Entitlements",
	properties: {
		Name: Schema.title(),
		[ENTITLEMENT_PRIMARY_KEY]: Schema.richText(),
		Organisation: Schema.richText(),
		Created: Schema.date(),
		Updated: Schema.date(),
	},
} satisfies SyncSchema<typeof ENTITLEMENT_PRIMARY_KEY>;

export const subscriptionSchema = {
	defaultName: "Salable Subscriptions",
	properties: {
		Name: Schema.title(),
		[SUBSCRIPTION_PRIMARY_KEY]: Schema.richText(),
		Organisation: Schema.richText(),
		Status: Schema.richText(),
		"Owner ID": Schema.richText(),
		"Owner Value": Schema.richText(),
		"Customer ID": Schema.richText(),
		"Stripe Subscription ID": Schema.richText(),
		Currency: Schema.richText(),
		Interval: Schema.richText(),
		"Interval Count": Schema.number(),
		"Cancel At Period End": Schema.checkbox(),
		"Is Perpetual": Schema.checkbox(),
		"Is Salable Only": Schema.checkbox(),
		"Plan IDs JSON": Schema.richText(),
		"Start Date": Schema.date(),
		"Cancelled At": Schema.date(),
		Created: Schema.date(),
		Updated: Schema.date(),
	},
} satisfies SyncSchema<typeof SUBSCRIPTION_PRIMARY_KEY>;

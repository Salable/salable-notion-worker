import { Worker, j } from "@notionhq/workers";

// Keep this file focused on Worker capability registration.
// Salable API behavior lives in src/salable/* and Notion schema mapping lives in src/notion/*.
import {
	createSalableEntitlement,
	createSalableFlatRatePlan,
	createSalableMeteredPromptPlan,
	createSalableProduct,
	setupSalableGoldTierDemo,
	setupSalableMeteredPromptDemo,
} from "./salable/catalog-writes.js";
import {
	getWorkerNotionIdentity,
	summarizeInitiatingAction,
} from "./notion/initiating-action.js";
import {
	salableEntitlementToProperties,
	salablePlanToProperties,
	salableProductToProperties,
	salableSubscriptionToProperties,
} from "./notion/mappers.js";
import {
	ENTITLEMENT_PRIMARY_KEY,
	ENTITLEMENT_SYNC_KEY,
	PLAN_PRIMARY_KEY,
	PLAN_SYNC_KEY,
	PRODUCT_PRIMARY_KEY,
	PRODUCT_SYNC_KEY,
	SUBSCRIPTION_PRIMARY_KEY,
	SUBSCRIPTION_SYNC_KEY,
	entitlementSchema,
	planSchema,
	productSchema,
	subscriptionSchema,
} from "./notion/schemas.js";
import { createSalableQuickCheckoutLink } from "./salable/checkout.js";
import { checkSalableConnection } from "./salable/connection.js";
import { runSalableDemoProduct } from "./salable/demo.js";
import {
	checkSalableEntitlements,
	listSalableEntitlements,
} from "./salable/entitlements.js";
import { nextAfter, type CursorState } from "./salable/pagination.js";
import {
	getSalablePlanResult,
	listSalablePlans,
	summarizePlanList,
} from "./salable/plans.js";
import {
	listSalableProducts,
	summarizeProductList,
} from "./salable/products.js";
import {
	listSalableReadResource,
	retrieveSalableReadResource,
	SALABLE_LIST_RESOURCES,
	SALABLE_RETRIEVE_RESOURCES,
	type SalableReadListInput,
} from "./salable/read-resources.js";
import { shouldUseMockSalable } from "./salable/client.js";
import {
	listSalableSubscriptions,
	retrieveSalableSubscription,
	summarizeSubscription,
	summarizeSubscriptionList,
} from "./salable/subscriptions.js";
import {
	cancelSalableSubscription,
	disableSalableSubscriptionAutoRenew,
	enableSalableSubscriptionAutoRenew,
} from "./salable/subscription-writes.js";
import {
	getSalablePromptUsage,
	recordSalableUsage,
	runSalableMeteredPromptDemo,
} from "./salable/usage.js";

const worker = new Worker();

const initiatingActionContextSchema = j.object({
	userId: j
		.string()
		.nullable()
		.describe(
			"Current initiating Notion user ID captured by the Custom Agent default prompt. Pass null only if unavailable.",
		),
	workspaceId: j
		.string()
		.nullable()
		.describe(
			"Current Notion workspace ID captured by the Custom Agent default prompt. Pass null only if unavailable.",
		),
});

function readListSchema(filters: readonly string[]) {
	const properties: Record<string, ReturnType<typeof j.string> | ReturnType<typeof j.integer>> = {};

	for (const filter of filters) {
		properties[filter] = filter === "limit"
			? j.integer().nullable().describe("Maximum records to return. Pass null to use the endpoint default.")
			: j.string().nullable().describe(`Optional ${filter} filter. Pass null if not needed.`);
	}

	return j.object(properties);
}

const readRetrieveSchema = j.object({
	id: j.string().describe("Salable resource ID to retrieve."),
	expand: j
		.string()
		.nullable()
		.describe("Optional comma-separated expand values. Pass null if not needed."),
});

// Sync capabilities materialize compact Salable account state into Notion-managed databases.
// They intentionally avoid dumping full raw Salable payloads into Notion rows.

worker.sync<typeof PRODUCT_PRIMARY_KEY, typeof productSchema, CursorState>(
	PRODUCT_SYNC_KEY,
	{
		primaryKeyProperty: PRODUCT_PRIMARY_KEY,
		schema: productSchema,
		mode: "replace",
		schedule: "30m",
		execute: async (state) => {
			const page = await listSalableProducts({
				limit: 100,
				after: state?.after,
				includeArchived: true,
			});
			const nextCursor = nextAfter(page);
			const hasMore = Boolean(page.hasMore && nextCursor);

			return {
				changes: page.data.map((product) => ({
					type: "upsert" as const,
					key: product.id,
					properties: salableProductToProperties(product),
				})),
				hasMore,
				nextState: hasMore ? { after: nextCursor } : undefined,
			};
		},
	},
);

worker.sync<typeof PLAN_PRIMARY_KEY, typeof planSchema, CursorState>(
	PLAN_SYNC_KEY,
	{
		primaryKeyProperty: PLAN_PRIMARY_KEY,
		schema: planSchema,
		mode: "replace",
		schedule: "30m",
		execute: async (state) => {
			const page = await listSalablePlans({
				limit: 100,
				after: state?.after,
				includeArchived: true,
			});
			const nextCursor = nextAfter(page);
			const hasMore = Boolean(page.hasMore && nextCursor);

			return {
				changes: page.data.map((plan) => ({
					type: "upsert" as const,
					key: plan.id,
					properties: salablePlanToProperties(plan),
				})),
				hasMore,
				nextState: hasMore ? { after: nextCursor } : undefined,
			};
		},
	},
);

worker.sync<typeof ENTITLEMENT_PRIMARY_KEY, typeof entitlementSchema, CursorState>(
	ENTITLEMENT_SYNC_KEY,
	{
		primaryKeyProperty: ENTITLEMENT_PRIMARY_KEY,
		schema: entitlementSchema,
		mode: "replace",
		schedule: "30m",
		execute: async (state) => {
			const page = await listSalableEntitlements({
				limit: 100,
				after: state?.after,
			});
			const nextCursor = nextAfter(page);
			const hasMore = Boolean(page.hasMore && nextCursor);

			return {
				changes: page.data.map((entitlement) => ({
					type: "upsert" as const,
					key: entitlement.id,
					properties: salableEntitlementToProperties(entitlement),
				})),
				hasMore,
				nextState: hasMore ? { after: nextCursor } : undefined,
			};
		},
	},
);

worker.sync<
	typeof SUBSCRIPTION_PRIMARY_KEY,
	typeof subscriptionSchema,
	CursorState
>(SUBSCRIPTION_SYNC_KEY, {
	primaryKeyProperty: SUBSCRIPTION_PRIMARY_KEY,
	schema: subscriptionSchema,
	mode: "replace",
	schedule: "30m",
	execute: async (state) => {
		const page = await listSalableSubscriptions({
			limit: 100,
			after: state?.after,
		});
		const nextCursor = nextAfter(page);
		const hasMore = Boolean(page.hasMore && nextCursor);

		return {
			changes: page.data.map((subscription) => ({
				type: "upsert" as const,
				key: subscription.id,
				properties: salableSubscriptionToProperties(subscription),
			})),
			hasMore,
			nextState: hasMore ? { after: nextCursor } : undefined,
		};
	},
});

worker.tool("checkSalableConnection", {
	title: "Check Salable Connection",
	description:
		"Check whether the Salable API key is configured and can read the Salable account without returning the key.",
	schema: j.object({}),
	execute: async () => {
		return checkSalableConnection();
	},
});

worker.tool("salable-demo-product", {
	title: "Salable Demo Product",
	description:
		"Check whether the current Notion workspace has the gold_tier_access Salable entitlement. Uses the Worker runtime workspace ID as the grantee ID, not a prompt-supplied ID.",
	schema: j.object({}),
	execute: async (_input, context) => {
		const workerIdentity = await getWorkerNotionIdentity(context);
		return runSalableDemoProduct(workerIdentity);
	},
});

worker.tool("createSalableProduct", {
	title: "Create Salable Product",
	description:
		"Create a Salable Product container for Plans and checkout settings.",
	schema: j.object({
		name: j.string().describe("Product name, such as Salable Notion Demo."),
		isActive: j
			.boolean()
			.nullable()
			.describe("Whether the product should be active. Pass null to default to true."),
		initiatingActionContext: initiatingActionContextSchema
			.nullable()
			.describe("Required agent-supplied context for this write action. Pass only userId and workspaceId."),
	}),
	execute: async ({ name, isActive, initiatingActionContext }, context) => {
		const workerIdentity = await getWorkerNotionIdentity(context);
		const initiatingAction = summarizeInitiatingAction(
			initiatingActionContext,
			workerIdentity,
		);

		return createSalableProduct({
			name,
			isActive,
			initiatingAction,
		});
	},
});

worker.tool("createSalableEntitlement", {
	title: "Create Salable Entitlement",
	description:
		"Create a Salable Entitlement that can be attached to Plans and checked for feature access.",
	schema: j.object({
		name: j
			.string()
			.describe("Entitlement name in lowercase snake_case, such as gold_tier_access."),
		initiatingActionContext: initiatingActionContextSchema
			.nullable()
			.describe("Required agent-supplied context for this write action. Pass only userId and workspaceId."),
	}),
	execute: async ({ name, initiatingActionContext }, context) => {
		const workerIdentity = await getWorkerNotionIdentity(context);
		const initiatingAction = summarizeInitiatingAction(
			initiatingActionContext,
			workerIdentity,
		);

		return createSalableEntitlement({
			name,
			initiatingAction,
		});
	},
});

worker.tool("createSalableFlatRatePlan", {
	title: "Create Salable Flat Rate Plan",
	description:
		"Create a paid recurring flat-rate Salable Plan with one Line Item, Price, Currency Option, and one or more Entitlements.",
	schema: j.object({
		productId: j.string().describe("Existing Salable product ID."),
		planName: j.string().describe("Plan name, such as Gold Tier."),
		entitlementIds: j
			.array(j.string())
			.describe("Salable entitlement IDs to attach to the plan."),
		lineItemName: j
			.string()
			.describe("Customer-facing line item name for invoices and checkout."),
		lineItemSlug: j
			.string()
			.describe("Line item slug using lowercase letters, numbers, and underscores, such as gold_tier_monthly."),
		unitAmount: j
			.integer()
			.describe("Price amount in the currency's minor unit, such as 4900 for USD 49.00."),
		currency: j
			.string()
			.nullable()
			.describe("Three-letter currency code such as USD. Pass null to default to USD."),
		interval: j
			.enum("day", "week", "month", "year")
			.nullable()
			.describe("Recurring billing interval. Pass null to default to month."),
		intervalCount: j
			.integer()
			.nullable()
			.describe("Interval count. Pass null to default to 1."),
		initiatingActionContext: initiatingActionContextSchema
			.nullable()
			.describe("Required agent-supplied context for this write action. Pass only userId and workspaceId."),
	}),
	execute: async (
		{
			productId,
			planName,
			entitlementIds,
			lineItemName,
			lineItemSlug,
			unitAmount,
			currency,
			interval,
			intervalCount,
			initiatingActionContext,
		},
		context,
	) => {
		const workerIdentity = await getWorkerNotionIdentity(context);
		const initiatingAction = summarizeInitiatingAction(
			initiatingActionContext,
			workerIdentity,
		);

		return createSalableFlatRatePlan({
			productId,
			planName,
			entitlementIds,
			lineItemName,
			lineItemSlug,
			unitAmount,
			currency,
			interval,
			intervalCount,
			initiatingAction,
		});
	},
});

worker.tool("setupSalableGoldTierDemo", {
	title: "Setup Salable Gold Tier Demo",
	description:
		"Create the default Salable demo catalog setup: Product, gold_tier_access Entitlement, and Gold Tier paid monthly USD Plan. Use when the user wants the guided demo setup created for them.",
	schema: j.object({
		productName: j
			.string()
			.nullable()
			.describe("Optional product name. Pass null to use Salable Notion Demo."),
		planName: j
			.string()
			.nullable()
			.describe("Optional plan name. Pass null to use Gold Tier."),
		unitAmount: j
			.integer()
			.nullable()
			.describe("Optional USD minor-unit amount. Pass null to use 4900 for USD 49.00."),
		currency: j
			.string()
			.nullable()
			.describe("Optional currency. Pass null to use USD."),
		initiatingActionContext: initiatingActionContextSchema
			.nullable()
			.describe("Required agent-supplied context for this write action. Pass only userId and workspaceId."),
	}),
	execute: async (
		{ productName, planName, unitAmount, currency, initiatingActionContext },
		context,
	) => {
		const workerIdentity = await getWorkerNotionIdentity(context);
		const initiatingAction = summarizeInitiatingAction(
			initiatingActionContext,
			workerIdentity,
		);

		return setupSalableGoldTierDemo({
			productName,
			planName,
			unitAmount,
			currency,
			initiatingAction,
		});
	},
});

worker.tool("createSalableMeteredPromptPlan", {
	title: "Create Salable Metered Prompt Plan",
	description:
		"Create a Salable Plan with two Line Items: flat-rate platform access and metered prompt character blocks.",
	schema: j.object({
		productId: j.string().describe("Existing Salable product ID."),
		planName: j
			.string()
			.describe("Plan name, such as Prompt Metered Pro."),
		entitlementIds: j
			.array(j.string())
			.describe("Salable entitlement IDs to attach to the plan."),
		baseLineItemName: j
			.string()
			.nullable()
			.describe("Optional base flat-rate line item name. Pass null for Prompt Platform Access."),
		baseLineItemSlug: j
			.string()
			.nullable()
			.describe("Optional base line item slug. Pass null for prompt_platform_access."),
		baseUnitAmount: j
			.integer()
			.nullable()
			.describe("Optional base subscription amount in minor units. Pass null for 4900."),
		meteredLineItemName: j
			.string()
			.nullable()
			.describe("Optional metered line item name. Pass null for Prompt Character Blocks."),
		meteredLineItemSlug: j
			.string()
			.nullable()
			.describe("Optional metered line item slug. Pass null for prompt_character_blocks."),
		meterSlug: j
			.string()
			.nullable()
			.describe("Optional meter slug. Pass null for prompt_character_blocks."),
		meteredUnitAmount: j
			.number()
			.nullable()
			.describe("Optional metered price per 1,000-character block. Pass null for 1 minor unit."),
		currency: j
			.string()
			.nullable()
			.describe("Three-letter currency code. Pass null for USD."),
		interval: j
			.enum("day", "week", "month", "year")
			.nullable()
			.describe("Recurring billing interval. Pass null for month."),
		intervalCount: j
			.integer()
			.nullable()
			.describe("Interval count. Pass null for 1."),
		initiatingActionContext: initiatingActionContextSchema
			.nullable()
			.describe("Required agent-supplied context for this write action. Pass only userId and workspaceId."),
	}),
	execute: async (
		{
			productId,
			planName,
			entitlementIds,
			baseLineItemName,
			baseLineItemSlug,
			baseUnitAmount,
			meteredLineItemName,
			meteredLineItemSlug,
			meterSlug,
			meteredUnitAmount,
			currency,
			interval,
			intervalCount,
			initiatingActionContext,
		},
		context,
	) => {
		const workerIdentity = await getWorkerNotionIdentity(context);
		const initiatingAction = summarizeInitiatingAction(
			initiatingActionContext,
			workerIdentity,
		);

		return createSalableMeteredPromptPlan({
			productId,
			planName,
			entitlementIds,
			baseLineItemName,
			baseLineItemSlug,
			baseUnitAmount,
			meteredLineItemName,
			meteredLineItemSlug,
			meterSlug,
			meteredUnitAmount,
			currency,
			interval,
			intervalCount,
			initiatingAction,
		});
	},
});

worker.tool("setupSalableMeteredPromptDemo", {
	title: "Setup Salable Metered Prompt Demo",
	description:
		"Create or reuse a Product and Entitlements, then create a Plan with flat-rate base access plus metered prompt character billing.",
	schema: j.object({
		productName: j
			.string()
			.nullable()
			.describe("Optional product name. Pass null for Salable Metered Prompt Demo."),
		planName: j
			.string()
			.nullable()
			.describe("Optional plan name. Pass null for Prompt Metered Pro."),
		baseUnitAmount: j
			.integer()
			.nullable()
			.describe("Optional base amount in minor units. Pass null for 4900."),
		meteredUnitAmount: j
			.number()
			.nullable()
			.describe("Optional per-block metered amount. Pass null for 1 minor unit."),
		currency: j
			.string()
			.nullable()
			.describe("Optional currency. Pass null for USD."),
		initiatingActionContext: initiatingActionContextSchema
			.nullable()
			.describe("Required agent-supplied context for this write action. Pass only userId and workspaceId."),
	}),
	execute: async (
		{
			productName,
			planName,
			baseUnitAmount,
			meteredUnitAmount,
			currency,
			initiatingActionContext,
		},
		context,
	) => {
		const workerIdentity = await getWorkerNotionIdentity(context);
		const initiatingAction = summarizeInitiatingAction(
			initiatingActionContext,
			workerIdentity,
		);

		return setupSalableMeteredPromptDemo({
			productName,
			planName,
			baseUnitAmount,
			meteredUnitAmount,
			currency,
			initiatingAction,
		});
	},
});

worker.tool("listSalableProducts", {
	title: "List Salable Products",
	description:
		"List Salable products with compact product summaries and plan counts.",
	schema: j.object({
		search: j
			.string()
			.nullable()
			.describe("Optional product name search. Pass null for no search."),
		includeArchived: j
			.boolean()
			.nullable()
			.describe("Whether to include archived products. Pass null for false."),
		limit: j
			.integer()
			.nullable()
			.describe("Maximum products to return. Pass null to use the default."),
	}),
	execute: async ({ search, includeArchived, limit }) => {
		const source = shouldUseMockSalable() ? "mock" : "salable_api";
		const page = await listSalableProducts({
			search,
			includeArchived,
			limit: limit ?? undefined,
		});

		return summarizeProductList(page, source);
	},
});

worker.tool("listSalablePlans", {
	title: "List Salable Plans",
	description:
		"List Salable plans with product, entitlement, line item, price, and currency summaries.",
	schema: j.object({
		productId: j
			.string()
			.nullable()
			.describe("Optional Salable product ID to filter by. Pass null for all products."),
		search: j
			.string()
			.nullable()
			.describe("Optional plan name search. Pass null for no search."),
		isActive: j
			.boolean()
			.nullable()
			.describe("Optional active-state filter. Pass null for all states."),
		currency: j
			.string()
			.nullable()
			.describe("Optional currency filter such as USD. Pass null for all currencies."),
		interval: j
			.enum("day", "week", "month", "year", "one_off")
			.nullable()
			.describe("Optional billing interval filter. Pass null for all intervals."),
		intervalCount: j
			.integer()
			.nullable()
			.describe("Optional interval count filter. Pass null for all counts."),
		includeArchived: j
			.boolean()
			.nullable()
			.describe("Whether to include archived plans. Pass null for false."),
		limit: j
			.integer()
			.nullable()
			.describe("Maximum plans to return. Pass null to use the default."),
	}),
	execute: async ({
		productId,
		search,
		isActive,
		currency,
		interval,
		intervalCount,
		includeArchived,
		limit,
	}) => {
		const source = shouldUseMockSalable() ? "mock" : "salable_api";
		const page = await listSalablePlans({
			productId,
			search,
			isActive,
			currency,
			interval,
			intervalCount,
			includeArchived,
			limit: limit ?? undefined,
		});

		return summarizePlanList(page, source);
	},
});

worker.tool("getSalablePlan", {
	title: "Get Salable Plan",
	description:
		"Retrieve one Salable plan by ID with compact product, entitlement, line item, price, and currency details.",
	schema: j.object({
		planId: j.string().describe("Salable plan ID to retrieve."),
	}),
	execute: async ({ planId }) => {
		return getSalablePlanResult(planId);
	},
});

worker.tool("listSalableEntitlements", {
	title: "List Salable Entitlements",
	description: "List Salable entitlements configured in the account.",
	schema: j.object({
		planId: j
			.string()
			.nullable()
			.describe("Optional plan ID to filter entitlements. Pass null for all."),
		search: j
			.string()
			.nullable()
			.describe("Optional entitlement name search. Pass null for no search."),
		limit: j
			.integer()
			.nullable()
			.describe("Maximum entitlements to return. Pass null to use the default."),
	}),
	execute: async ({ planId, search, limit }) => {
		const source = shouldUseMockSalable() ? "mock" : "salable_api";
		const page = await listSalableEntitlements({
			planId,
			search,
			limit: limit ?? undefined,
		});

		return {
			source,
			count: page.data.length,
			hasMore: page.hasMore,
			nextCursor: page.nextCursor ?? null,
			entitlements: page.data.map((entitlement) => ({
				id: entitlement.id,
				name: entitlement.name,
				organisation: entitlement.organisation,
				createdAt: entitlement.createdAt,
				updatedAt: entitlement.updatedAt,
			})),
		};
	},
});

worker.tool("checkSalableEntitlements", {
	title: "Check Salable Entitlements",
	description:
		"Check active Salable entitlements for a grantee, optionally scoped by owner.",
	schema: j.object({
		granteeId: j
			.string()
			.describe("Grantee ID from the customer application, such as user_123."),
		owner: j
			.string()
			.nullable()
			.describe("Optional owner scope, such as an organization or billing owner ID. Pass null if not needed."),
	}),
	execute: async ({ granteeId, owner }) => {
		return checkSalableEntitlements({ granteeId, owner });
	},
});

worker.tool("recordSalableUsage", {
	title: "Record Salable Usage",
	description:
		"Record generic metered usage for one Salable owner and meter slug. Requires an idempotency key unless dryRun is true.",
	schema: j.object({
		owner: j.string().describe("Salable owner value to bill usage against."),
		meterSlug: j.string().describe("Salable meter slug, such as prompt_character_blocks."),
		increment: j.integer().describe("Usage increment to record. Must be at least 1."),
		idempotencyKey: j
			.string()
			.nullable()
			.describe("Unique idempotency key for billable usage. Pass null only for dryRun."),
		dryRun: j
			.boolean()
			.nullable()
			.describe("When true, validate and return the usage increment without calling Salable."),
		initiatingActionContext: initiatingActionContextSchema
			.nullable()
			.describe("Required agent-supplied context for non-dry-run usage recording. Pass only userId and workspaceId."),
	}),
	execute: async (
		{ owner, meterSlug, increment, idempotencyKey, dryRun, initiatingActionContext },
		context,
	) => {
		const workerIdentity = await getWorkerNotionIdentity(context);
		const initiatingAction = summarizeInitiatingAction(
			initiatingActionContext,
			workerIdentity,
		);

		return recordSalableUsage({
			owner,
			meterSlug,
			increment,
			idempotencyKey,
			dryRun,
			initiatingAction,
		});
	},
});

worker.tool("salable-metered-prompt-demo", {
	title: "Salable Metered Prompt Demo",
	description:
		"Check workspace access for metered_prompt_access, count prompt characters, and record prompt_character_blocks usage when licensed.",
	schema: j.object({
		promptText: j
			.string()
			.describe("Prompt text to meter. The tool returns only counts, not the prompt text."),
		idempotencyKey: j
			.string()
			.nullable()
			.describe("Unique idempotency key for billable usage. Pass null only for dryRun."),
		dryRun: j
			.boolean()
			.nullable()
			.describe("When true, count characters and billed units without recording usage."),
		initiatingActionContext: initiatingActionContextSchema
			.nullable()
			.describe("Required agent-supplied context for non-dry-run usage recording. Pass only userId and workspaceId."),
	}),
	execute: async (
		{ promptText, idempotencyKey, dryRun, initiatingActionContext },
		context,
	): Promise<any> => {
		const workerIdentity = await getWorkerNotionIdentity(context);
		const initiatingAction = summarizeInitiatingAction(
			initiatingActionContext,
			workerIdentity,
		);

		return runSalableMeteredPromptDemo({
			workerIdentity,
			promptText,
			idempotencyKey,
			dryRun,
			initiatingAction,
		});
	},
});

worker.tool("getSalablePromptUsage", {
	title: "Get Salable Prompt Usage",
	description:
		"Read current prompt character block usage for the workspace or a supplied owner.",
	schema: j.object({
		owner: j
			.string()
			.nullable()
			.describe("Optional Salable owner value. Pass null to use the Worker runtime workspace ID."),
		meterSlug: j
			.string()
			.nullable()
			.describe("Optional meter slug. Pass null for prompt_character_blocks."),
		status: j
			.string()
			.nullable()
			.describe("Optional usage record status. Pass null for current."),
	}),
	execute: async ({ owner, meterSlug, status }, context): Promise<any> => {
		const workerIdentity = await getWorkerNotionIdentity(context);
		return getSalablePromptUsage({ workerIdentity, owner, meterSlug, status });
	},
});

worker.tool("listSalableSubscriptions", {
	title: "List Salable Subscriptions",
	description:
		"List Salable subscriptions, optionally filtered by owner, status, search text, or plan ID.",
	schema: j.object({
		owner: j
			.string()
			.nullable()
			.describe("Optional owner value to filter subscriptions. Pass null for all."),
		status: j
			.string()
			.nullable()
			.describe("Optional subscription status filter. Pass null for all statuses."),
		search: j
			.string()
			.nullable()
			.describe("Optional search across subscription, owner, plan, product, and price identifiers. Pass null for no search."),
		planId: j
			.string()
			.nullable()
			.describe("Optional plan ID to filter subscriptions. Pass null for all plans."),
		limit: j
			.integer()
			.nullable()
			.describe("Maximum subscriptions to return. Pass null to use the default."),
	}),
	execute: async ({ owner, status, search, planId, limit }) => {
		const source = shouldUseMockSalable() ? "mock" : "salable_api";
		const page = await listSalableSubscriptions({
			owner,
			status,
			search,
			planId,
			limit: limit ?? undefined,
		});

		return summarizeSubscriptionList(page, source);
	},
});

worker.tool("getSalableSubscription", {
	title: "Get Salable Subscription",
	description:
		"Retrieve one Salable subscription by ID with owner and subscription plan summaries.",
	schema: j.object({
		subscriptionId: j.string().describe("Salable subscription ID to retrieve."),
	}),
	execute: async ({ subscriptionId }) => {
		const source = shouldUseMockSalable() ? "mock" : "salable_api";
		const subscription = await retrieveSalableSubscription(subscriptionId);

		return {
			found: Boolean(subscription),
			source,
			subscription: subscription ? summarizeSubscription(subscription) : null,
			notes: subscription
				? []
				: [`No Salable subscription found for ID ${subscriptionId}.`],
		};
	},
});

worker.tool("cancelSalableSubscription", {
	title: "Cancel Salable Subscription",
	description:
		"Cancel one Salable subscription immediately. Requires exact confirmation and initiating action context.",
	schema: j.object({
		subscriptionId: j.string().describe("Exact Salable subscription ID to cancel."),
		confirm: j
			.string()
			.nullable()
			.describe('Must be exactly "cancel subscription" to execute.'),
		initiatingActionContext: initiatingActionContextSchema
			.nullable()
			.describe("Required agent-supplied context for this write action. Pass only userId and workspaceId."),
	}),
	execute: async ({ subscriptionId, confirm, initiatingActionContext }, context) => {
		const workerIdentity = await getWorkerNotionIdentity(context);
		const initiatingAction = summarizeInitiatingAction(
			initiatingActionContext,
			workerIdentity,
		);

		return cancelSalableSubscription({
			subscriptionId,
			confirm,
			initiatingAction,
		});
	},
});

worker.tool("disableSalableSubscriptionAutoRenew", {
	title: "Disable Salable Subscription Auto Renew",
	description:
		"Disable auto-renew for one Salable subscription, causing it to cancel at period end. Requires exact confirmation and initiating action context.",
	schema: j.object({
		subscriptionId: j
			.string()
			.describe("Exact Salable subscription ID to set to cancel at period end."),
		confirm: j
			.string()
			.nullable()
			.describe('Must be exactly "disable auto renew" to execute.'),
		initiatingActionContext: initiatingActionContextSchema
			.nullable()
			.describe("Required agent-supplied context for this write action. Pass only userId and workspaceId."),
	}),
	execute: async ({ subscriptionId, confirm, initiatingActionContext }, context) => {
		const workerIdentity = await getWorkerNotionIdentity(context);
		const initiatingAction = summarizeInitiatingAction(
			initiatingActionContext,
			workerIdentity,
		);

		return disableSalableSubscriptionAutoRenew({
			subscriptionId,
			confirm,
			initiatingAction,
		});
	},
});

worker.tool("enableSalableSubscriptionAutoRenew", {
	title: "Enable Salable Subscription Auto Renew",
	description:
		"Enable auto-renew for one Salable subscription. Requires exact confirmation and initiating action context.",
	schema: j.object({
		subscriptionId: j
			.string()
			.describe("Exact Salable subscription ID to resume auto-renew."),
		confirm: j
			.string()
			.nullable()
			.describe('Must be exactly "enable auto renew" to execute.'),
		initiatingActionContext: initiatingActionContextSchema
			.nullable()
			.describe("Required agent-supplied context for this write action. Pass only userId and workspaceId."),
	}),
	execute: async ({ subscriptionId, confirm, initiatingActionContext }, context) => {
		const workerIdentity = await getWorkerNotionIdentity(context);
		const initiatingAction = summarizeInitiatingAction(
			initiatingActionContext,
			workerIdentity,
		);

		return enableSalableSubscriptionAutoRenew({
			subscriptionId,
			confirm,
			initiatingAction,
		});
	},
});

worker.tool("createSalableQuickCheckoutLink", {
	title: "Create Salable Quick Checkout Link",
	description:
		"Create a hosted Salable Checkout URL for one existing plan, owner, and optional grantee. Payment completion happens in Stripe Checkout.",
	schema: j.object({
		planId: j.string().describe("Existing Salable plan ID to purchase."),
		owner: j
			.string()
			.describe("Owner identifier from the customer application, such as user_123 or org_123."),
		grantee: j
			.string()
			.nullable()
			.describe("Optional grantee ID or group ID that receives access. Pass null to let Salable create a group for the owner."),
		interval: j
			.enum("day", "week", "month", "year")
			.nullable()
			.describe("Billing interval. Use null only for one-off purchases."),
		intervalCount: j
			.integer()
			.nullable()
			.describe("Number of intervals between billings. Use null only for one-off purchases."),
		currency: j
			.string()
			.nullable()
			.describe("Optional three-letter currency code such as USD. Pass null for geolocation/default behavior."),
		successUrl: j
			.string()
			.nullable()
			.describe("Optional Stripe Checkout success URL. Pass null to use Product defaults."),
		cancelUrl: j
			.string()
			.nullable()
			.describe("Optional Stripe Checkout cancel URL. Pass null to use Product defaults."),
		email: j
			.string()
			.nullable()
			.describe("Optional customer email to pre-fill Checkout. Pass null if unknown."),
		quantityLineItemSlug: j
			.string()
			.nullable()
			.describe("Optional line item slug for quantity metadata, such as a per-seat line item. Pass null if not needed."),
		quantity: j
			.integer()
			.nullable()
			.describe("Optional quantity for quantityLineItemSlug. Pass null if not needed."),
		initiatingActionContext: initiatingActionContextSchema
			.nullable()
			.describe("Required agent-supplied context for this write action. Pass only userId and workspaceId; pass null only to receive a validation error."),
	}),
	execute: async (
		{
			planId,
			owner,
			grantee,
			interval,
			intervalCount,
			currency,
			successUrl,
			cancelUrl,
			email,
			quantityLineItemSlug,
			quantity,
			initiatingActionContext,
		},
		context,
	) => {
		const workerIdentity = await getWorkerNotionIdentity(context);
		const initiatingAction = summarizeInitiatingAction(
			initiatingActionContext,
			workerIdentity,
		);

		return createSalableQuickCheckoutLink({
			planId,
			owner,
			grantee,
			interval,
			intervalCount,
			currency,
			successUrl,
			cancelUrl,
			email,
			quantityLineItemSlug,
			quantity,
			initiatingAction,
		});
	},
});

// Expanded read-only tools are generated from a descriptor allowlist. This keeps broad
// OpenAPI coverage without exposing a generic arbitrary HTTP proxy to the agent.
for (const descriptor of SALABLE_LIST_RESOURCES) {
	worker.tool(descriptor.key, {
		title: descriptor.title,
		description: descriptor.description,
		schema: readListSchema(descriptor.filters),
		execute: async (input): Promise<any> => {
			return listSalableReadResource({
				key: descriptor.key,
				input: input as SalableReadListInput,
				source: shouldUseMockSalable() ? "mock" : "salable_api",
			});
		},
	});
}

for (const descriptor of SALABLE_RETRIEVE_RESOURCES) {
	worker.tool(descriptor.key, {
		title: descriptor.title,
		description: descriptor.description,
		schema: readRetrieveSchema,
		execute: async ({ id, expand }): Promise<any> => {
			return retrieveSalableReadResource({
				key: descriptor.key,
				id,
				expand,
				source: shouldUseMockSalable() ? "mock" : "salable_api",
			});
		},
	});
}

export default worker;

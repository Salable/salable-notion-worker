import { loadLocalEnv } from "./load-env.mjs";

loadLocalEnv();
process.env.SALABLE_REQUIRE_API = "1";

if (!process.env.SALABLE_API_KEY) {
	throw new Error("Missing SALABLE_API_KEY. Create salable-worker/.env first.");
}

const { default: worker } = await import("../dist/index.js");

const plans = await worker.run(
	"listSalablePlans",
	{
		productId: null,
		search: null,
		isActive: true,
		currency: "USD",
		interval: "month",
		intervalCount: 1,
		includeArchived: null,
		limit: 10,
	},
	{ concreteOutput: true },
);

const selectedPlan = plans.plans?.[0];
if (!selectedPlan) {
	throw new Error("No active monthly USD Salable plan was found.");
}

const suffix = Date.now();
const owner = `owner_notion_worker_${suffix}`;
const grantee = `grantee_notion_worker_${suffix}`;

const result = await worker.run(
	"createSalableQuickCheckoutLink",
	{
		planId: selectedPlan.id,
		owner,
		grantee,
		interval: "month",
		intervalCount: 1,
		currency: "USD",
		successUrl: "https://example.com/salable-worker-success",
		cancelUrl: "https://example.com/salable-worker-cancel",
		email: null,
		quantityLineItemSlug: null,
		quantity: null,
		initiatingActionContext: {
			userId: "local_operator",
			workspaceId: "local_workspace",
		},
	},
	{ concreteOutput: true },
);

console.log(
	JSON.stringify(
		{
			selectedPlan: {
				id: selectedPlan.id,
				name: selectedPlan.name,
				productId: selectedPlan.productId,
			},
			owner,
			grantee,
			checkout: result,
			nextPrompt:
				`After completing Checkout, ask the agent to list subscriptions for owner ${owner} and check entitlements for grantee ${grantee}.`,
		},
		null,
		2,
	),
);

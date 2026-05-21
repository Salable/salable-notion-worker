import { loadLocalEnv } from "./load-env.mjs";

loadLocalEnv();
process.env.SALABLE_REQUIRE_API = "1";

if (!process.env.SALABLE_API_KEY) {
	throw new Error("Missing SALABLE_API_KEY. Create salable-worker/.env first.");
}

const { default: worker } = await import("../dist/index.js");

const connection = await worker.run(
	"checkSalableConnection",
	{},
	{ concreteOutput: true },
);
const products = await worker.run(
	"listSalableProducts",
	{ search: null, includeArchived: null, limit: 5 },
	{ concreteOutput: true },
);
const plans = await worker.run(
	"listSalablePlans",
	{
		productId: null,
		search: null,
		isActive: true,
		currency: null,
		interval: null,
		intervalCount: null,
		includeArchived: null,
		limit: 5,
	},
	{ concreteOutput: true },
);
const subscriptions = await worker.run(
	"listSalableSubscriptions",
	{ owner: null, status: null, search: null, planId: null, limit: 5 },
	{ concreteOutput: true },
);

console.log(
	JSON.stringify(
		{
			connection,
			products,
			plans,
			subscriptions,
		},
		null,
		2,
	),
);

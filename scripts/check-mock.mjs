process.env.SALABLE_MOCK = "1";

const { default: worker } = await import("../dist/index.js");

const checks = {
	connection: await worker.run("checkSalableConnection", {}, { concreteOutput: true }),
	products: await worker.run(
		"listSalableProducts",
		{ search: null, includeArchived: null, limit: 10 },
		{ concreteOutput: true },
	),
	plans: await worker.run(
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
	),
	plan: await worker.run(
		"getSalablePlan",
		{ planId: "plan_mock_pro_monthly" },
		{ concreteOutput: true },
	),
	entitlements: await worker.run(
		"checkSalableEntitlements",
		{ granteeId: "grantee_demo_001", owner: "owner_demo_001" },
		{ concreteOutput: true },
	),
	subscriptions: await worker.run(
		"listSalableSubscriptions",
		{
			owner: "owner_demo_001",
			status: null,
			search: null,
			planId: null,
			limit: 10,
		},
		{ concreteOutput: true },
	),
};

console.log(JSON.stringify(checks, null, 2));

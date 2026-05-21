process.env.SALABLE_MOCK = "1";

const { default: worker } = await import("../dist/index.js");

const result = await worker.run(
	"createSalableQuickCheckoutLink",
	{
		planId: "plan_mock_pro_monthly",
		owner: "owner_demo_001",
		grantee: "grantee_demo_001",
		interval: "month",
		intervalCount: 1,
		currency: "USD",
		successUrl: "https://example.com/success",
		cancelUrl: "https://example.com/cancel",
		email: "demo@example.com",
		quantityLineItemSlug: null,
		quantity: null,
		initiatingActionContext: {
			userId: "local_operator",
			workspaceId: "local_workspace",
		},
	},
	{ concreteOutput: true },
);

console.log(JSON.stringify(result, null, 2));

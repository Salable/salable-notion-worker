# Test 03: Gold Tier Setup And Checkout

Copy this into the Notion Custom Agent chat:

```text
Create the Salable Gold Tier demo setup step by step, then create Checkout.

Use these defaults:
- Product: Salable Notion Demo
- Entitlement: gold_tier_access
- Plan: Gold Tier
- Line item: Gold Tier Monthly Subscription
- Line item slug: gold_tier_monthly
- Currency: USD
- Interval: month
- Interval count: 1
- Unit amount: 4900

First create the Product with createSalableProduct. Then create the Entitlement with createSalableEntitlement. Then create the flat-rate Plan with createSalableFlatRatePlan. After the Plan exists, create a hosted Checkout link with createSalableQuickCheckoutLink, using this workspace ID as both owner and grantee.

For every write tool call, include initiatingActionContext with exactly userId and workspaceId. Never include names, emails, page details, prompt text, or other fields in initiatingActionContext.

Return the Product ID, Entitlement ID, Plan ID, and Checkout URL. Tell me to complete Checkout before we verify access.
```

Expected outcome:

- The agent creates Product, Entitlement, and Plan.
- It creates a hosted Checkout URL.
- It does not invent IDs.

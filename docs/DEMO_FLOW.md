# How To Run The Gold Tier Demo

This guide shows the intended end-to-end demo flow for the Salable Notion Worker.

## Goal

Show that a Notion workspace can move from Basic Tier to Gold Tier by purchasing a Salable Plan that grants `gold_tier_access`.

## Step 1: Check The Current Tier

Ask the Custom Agent:

```text
Run the Salable Gold Tier demo for this workspace.
```

Expected tool call:

```text
salable-demo-product
```

The tool uses the Worker runtime workspace ID as the Salable Grantee ID. It does not accept a prompt-supplied Grantee ID.

## Step 2: Create The Salable Catalog Setup

If the workspace is on Basic Tier and no Gold Tier Plan exists, use the step-by-step creation flow:

1. `createSalableProduct`
   - name: `Salable Notion Demo`
2. `createSalableEntitlement`
   - name: `gold_tier_access`
3. `createSalableFlatRatePlan`
   - plan name: `Gold Tier`
   - line item name: `Gold Tier Monthly Subscription`
   - line item slug: `gold_tier_monthly`
   - unit amount: `4900`
   - currency: `USD`
   - interval: `month`
   - interval count: `1`

Use `setupSalableGoldTierDemo` only when the user wants a one-call setup instead of the educational step-by-step flow.

## Step 3: Create Checkout

Use `createSalableQuickCheckoutLink` with:

- `owner`: the Notion workspace ID returned by `salable-demo-product`
- `grantee`: the same Notion workspace ID
- `planId`: the Gold Tier Plan ID
- `interval`: `month`
- `intervalCount`: `1`
- `currency`: `USD`

Every write call must include `initiatingActionContext` with only:

- `userId`
- `workspaceId`

## Step 4: Complete Hosted Checkout

Open the returned hosted Checkout URL and complete payment in Salable/Stripe Test Mode.

Treat the Checkout URL as sensitive. Do not paste it into public docs or logs.

## Step 5: Recheck The License

Ask the Custom Agent:

```text
I completed Checkout. Check the Gold Tier license again.
```

Expected tool call:

```text
salable-demo-product
```

Expected result after successful purchase:

```text
Welcome to Gold Tier.
```

The response should include:

- the workspace Grantee ID,
- checked entitlement `gold_tier_access`,
- evidence that the entitlement was returned by Salable.

## Optional: Cancel Or Resume

To cancel immediately, use `cancelSalableSubscription` with:

```json
{
  "confirm": "cancel subscription"
}
```

To cancel at period end, use `disableSalableSubscriptionAutoRenew` with:

```json
{
  "confirm": "disable auto renew"
}
```

To resume renewal, use `enableSalableSubscriptionAutoRenew` with:

```json
{
  "confirm": "enable auto renew"
}
```

Always inspect the Subscription first and summarize before/after state.

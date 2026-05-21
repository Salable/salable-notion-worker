# RUNBOOK: Salable Notion Worker

Source date: 2026-05-20

## Local Setup

From the repository root:

```bash
npm install
npm run build
```

The Worker falls back to mock data when `SALABLE_API_KEY` is not set. To force mock mode:

```bash
export SALABLE_MOCK=1
```

To force live API mode:

```bash
export SALABLE_REQUIRE_API=1
```

## Local `.env`

For live local checks, create `.env`:

```bash
SALABLE_API_KEY=...
```

The local scripts load `.env` themselves. The Worker source only reads `process.env`.

Never commit `.env`, API keys, checkout URLs, portal URLs, webhook signing secrets, or raw run logs.

Do not commit `workers.json` for a reusable/shared copy. It contains Notion workspace and Worker deployment IDs. See `SHARING_AUDIT.md`.

## Inspect Capabilities

```bash
node --input-type=module -e "import worker from './dist/index.js'; console.log(JSON.stringify(worker.capabilities, null, 2));"
```

Expected current syncs:

- `salableProductsBackfill`
- `salablePlansBackfill`
- `salableEntitlementsBackfill`
- `salableSubscriptionsBackfill`

Expected current tools:

- `checkSalableConnection`
- `salable-demo-product`
- `createSalableProduct`
- `createSalableEntitlement`
- `createSalableFlatRatePlan`
- `createSalableMeteredPromptPlan`
- `setupSalableGoldTierDemo`
- `setupSalableMeteredPromptDemo`
- `recordSalableUsage`
- `salable-metered-prompt-demo`
- `getSalablePromptUsage`
- `listSalableProducts`
- `listSalablePlans`
- `getSalablePlan`
- `listSalableEntitlements`
- `checkSalableEntitlements`

Additional read-only tools are registered for AI conversations/messages, API keys, carts, currency options, destinations, events, event attempts, grantees, groups, line items, memberships, meters, owners, payment integrations, prices, receipts, signing keys, subscription plans, subscription plan line items, tier tags, tiers, usage records, and webhooks.

Admin-ish read tools mask secret-like fields in returned JSON, but outputs may still contain operational IDs and should be handled carefully.

Subscription lifecycle write tools:

- `cancelSalableSubscription` requires `confirm: "cancel subscription"`.
- `disableSalableSubscriptionAutoRenew` requires `confirm: "disable auto renew"`.
- `enableSalableSubscriptionAutoRenew` requires `confirm: "enable auto renew"`.
- All three require `initiatingActionContext` with only `userId` and `workspaceId`.

Subscription read and Checkout tools:

- `listSalableSubscriptions`
- `getSalableSubscription`
- `createSalableQuickCheckoutLink`

## Mock Checks

```bash
npm run build
node scripts/check-mock.mjs
node scripts/check-checkout-mock.mjs
```

## Live Read Check

After creating `.env`:

```bash
npm run build
node scripts/check-live.mjs
```

This checks:

- Salable API key presence and low-risk product read probe.
- Product listing.
- Active plan listing.
- Recent subscription listing.

It does not print the API key.

## Live Checkout Check

Only run this when you are ready to create a hosted Checkout URL in Salable Test Mode:

```bash
npm run build
node scripts/check-checkout-live.mjs
```

The script finds the first active monthly USD plan, creates a unique owner/grantee pair, creates Checkout, and prints the hosted Checkout URL. Treat the output as sensitive.

## Deployed Secret

Set the API key as a deployed Worker secret:

```bash
ntn workers env set SALABLE_API_KEY=...
```

Optional if Salable ever needs a non-default base URL:

```bash
ntn workers env set SALABLE_BASE_URL=https://salable.app
```

## Deploy

Only deploy when deployment is requested:

```bash
ntn login
ntn workers deploy
ntn workers capabilities list
```

## Hosted Tool Examples

```bash
ntn workers exec checkSalableConnection -d '{}'
ntn workers exec salable-demo-product -d '{}'
ntn workers exec createSalableProduct -d '{"name":"Salable Notion Demo","isActive":true,"initiatingActionContext":{"userId":"operator","workspaceId":"local"}}'
ntn workers exec createSalableEntitlement -d '{"name":"gold_tier_access","initiatingActionContext":{"userId":"operator","workspaceId":"local"}}'
ntn workers exec createSalableFlatRatePlan -d '{"productId":"prod_...","planName":"Gold Tier","entitlementIds":["ent_..."],"lineItemName":"Gold Tier Monthly Subscription","lineItemSlug":"gold_tier_monthly","unitAmount":4900,"currency":"USD","interval":"month","intervalCount":1,"initiatingActionContext":{"userId":"operator","workspaceId":"local"}}'
ntn workers exec setupSalableGoldTierDemo -d '{"productName":null,"planName":null,"unitAmount":null,"currency":null,"initiatingActionContext":{"userId":"operator","workspaceId":"local"}}'
ntn workers exec setupSalableMeteredPromptDemo -d '{"productName":null,"planName":null,"baseUnitAmount":null,"meteredUnitAmount":null,"currency":null,"initiatingActionContext":{"userId":"operator","workspaceId":"local"}}'
ntn workers exec salable-metered-prompt-demo -d '{"promptText":"Count this prompt without recording usage.","idempotencyKey":null,"dryRun":true,"initiatingActionContext":null}'
ntn workers exec listSalableProducts -d '{"search":null,"includeArchived":null,"limit":5}'
ntn workers exec listSalableOwners -d '{"search":null,"after":null,"before":null,"limit":5}'
ntn workers exec listSalableLineItems -d '{"planId":null,"after":null,"before":null,"limit":5,"expand":null}'
ntn workers exec listSalableWebhooks -d '{"after":null,"before":null,"limit":5}'
ntn workers exec listSalablePlans -d '{"productId":null,"search":null,"isActive":true,"currency":"USD","interval":"month","intervalCount":1,"includeArchived":null,"limit":5}'
ntn workers exec getSalablePlan -d '{"planId":"plan_..."}'
ntn workers exec checkSalableEntitlements -d '{"granteeId":"grantee_...","owner":"owner_..."}'
ntn workers exec listSalableSubscriptions -d '{"owner":"owner_...","status":null,"search":null,"planId":null,"limit":5}'
```

Guarded lifecycle examples:

```bash
ntn workers exec cancelSalableSubscription -d '{"subscriptionId":"sub_...","confirm":"cancel subscription","initiatingActionContext":{"userId":"operator","workspaceId":"local"}}'
ntn workers exec disableSalableSubscriptionAutoRenew -d '{"subscriptionId":"sub_...","confirm":"disable auto renew","initiatingActionContext":{"userId":"operator","workspaceId":"local"}}'
ntn workers exec enableSalableSubscriptionAutoRenew -d '{"subscriptionId":"sub_...","confirm":"enable auto renew","initiatingActionContext":{"userId":"operator","workspaceId":"local"}}'
```

Write-capable hosted checkout example:

```bash
ntn workers exec createSalableQuickCheckoutLink -d '{"planId":"plan_...","owner":"owner_demo_001","grantee":"grantee_demo_001","interval":"month","intervalCount":1,"currency":"USD","successUrl":null,"cancelUrl":null,"email":null,"quantityLineItemSlug":null,"quantity":null,"initiatingActionContext":{"userId":"operator","workspaceId":"local"}}'
```

Generic usage recording example:

```bash
ntn workers exec recordSalableUsage -d '{"owner":"owner_...","meterSlug":"prompt_character_blocks","increment":1,"idempotencyKey":"usage-unique-id","dryRun":false,"initiatingActionContext":{"userId":"operator","workspaceId":"local"}}'
```

## Custom Agent Instruction

```text
You are a Salable billing operations agent. Never invent Salable IDs. First list or retrieve catalog records, then call exact tools by ID. For checkout, summarize the selected Product, Plan, interval, currency, Owner, and Grantee before creating the hosted Checkout link. After Checkout is complete, list subscriptions for the Owner and check entitlements for the Grantee.

For the workspace license demo, call salable-demo-product with no input. Do not provide a grantee ID. The tool derives the grantee ID from the Worker runtime workspace ID and checks gold_tier_access. If it returns Basic Tier, guide the user through creating the Salable app setup in this order: createSalableProduct, createSalableEntitlement, createSalableFlatRatePlan. Use setupSalableGoldTierDemo only if the user asks for the fastest one-call setup. After a Gold Tier Plan exists, call createSalableQuickCheckoutLink.

For every createSalableQuickCheckoutLink call, include initiatingActionContext with exactly two fields:
- userId: the current initiating Notion user ID visible to you.
- workspaceId: the current Notion workspace ID visible to you.

Do not include names, emails, prompt text, page details, Slack details, confidence, or evidence in initiatingActionContext. Never ask the user to paste a Salable API key into chat.
```

## Current Caveats

- Worker secrets are per deployed Worker. Use one deployment per Salable account/workspace for v1.
- Hosted CLI calls to salable-demo-product may not reproduce Custom Agent Notion auth. The intended runtime is a Notion Custom Agent tool invocation.
- The current SDK baseline does not expose `worker.webhook`; Salable event handling should start with polling/sync tools unless the SDK is upgraded.
- `createSalableQuickCheckoutLink` returns hosted URLs. Treat run logs as sensitive.
- Subscription lifecycle tools are available, but they require exact confirmation text and `initiatingActionContext` before any write occurs.

# Salable Notion Worker

Example [Notion Worker](https://developers.notion.com/workers/get-started/overview) integration for [Salable](https://salable.app). This repository shows how to connect Notion Custom Agents and Notion-managed sync databases to Salable billing, Checkout, Entitlements, Subscriptions, and metered usage.

## What This Example Demonstrates

- Sync Salable Products, Plans, Entitlements, and Subscriptions into Notion-managed databases.
- Let a Notion Custom Agent inspect Salable account state through typed Worker tools.
- Create a Product, Entitlement, and Plan from Notion.
- Generate hosted Salable Checkout links.
- Check workspace-level Entitlements from Notion.
- Record metered usage for prompt-character billing.
- Guard write tools with explicit `initiatingActionContext` and confirmation text.

This is an example project, not a generic Salable API proxy. Tools are narrow by design so agents can make safer, more predictable calls.

## Salable Concepts Used

Salable is a subscription billing and entitlement platform for SaaS products. It manages Products, Plans, Line Items, Prices, Carts, Checkout, Subscriptions, Owners, Grantees, Groups, Usage, Webhooks, and Entitlements on top of Stripe.

In this Worker:

- Salable is the source of truth for billing and feature access.
- Notion provides the Custom Agent interface and synced operational views.
- The demo uses the Notion workspace ID as the Salable Owner and Grantee.

Learn more:

- [Salable documentation](https://salable.app/docs)
- [Salable API reference](https://salable.app/docs/openapi/scalar)
- [Salable OpenAPI spec](https://salable.app/openapi.yaml)
- [Salable LLM docs index](https://salable.app/llms.txt)
- [Notion Workers docs](https://developers.notion.com/workers/get-started/overview)
- [Notion CLI docs](https://developers.notion.com/cli/get-started/overview)
- [Notion Custom Agents help](https://www.notion.com/help/custom-agents)

## Repository Layout

```text
src/index.ts                  # Worker sync/tool registration
src/salable/                  # Salable API client and helpers
src/notion/                   # Notion sync schemas and mappers
scripts/                      # Local mock/live verification scripts
docs/                         # Project documentation
test-prompts/                 # Copy-paste Custom Agent test prompts
CUSTOM_AGENT_INSTRUCTIONS.md  # Copy-paste Custom Agent instructions
RUNBOOK.md                    # Command reference
AGENTS.md                     # Coding-agent guidance
```

## Current Capabilities

### Syncs

- `salableProductsBackfill`
- `salablePlansBackfill`
- `salableEntitlementsBackfill`
- `salableSubscriptionsBackfill`

### Main Tools

- Connection and demo checks: `checkSalableConnection`, `salable-demo-product`
- Catalog writes: `createSalableProduct`, `createSalableEntitlement`, `createSalableFlatRatePlan`, `createSalableMeteredPromptPlan`
- Demo setup: `setupSalableGoldTierDemo`, `setupSalableMeteredPromptDemo`
- Checkout: `createSalableQuickCheckoutLink`
- Entitlements: `checkSalableEntitlements`, `listSalableEntitlements`
- Subscriptions: `listSalableSubscriptions`, `getSalableSubscription`, `cancelSalableSubscription`, `disableSalableSubscriptionAutoRenew`, `enableSalableSubscriptionAutoRenew`
- Metered usage: `recordSalableUsage`, `salable-metered-prompt-demo`, `getSalablePromptUsage`
- Expanded read-only tools for safe Salable `GET` endpoint families, including Owners, Grantees, Groups, Carts, Prices, Usage Records, Events, Webhooks, Receipts, Meters, and more.

See [`docs/CAPABILITIES.md`](./docs/CAPABILITIES.md) for the full list.

## Quick Start

Install dependencies and build:

```bash
npm install
npm run build
```

Run local mock checks without a Salable API key:

```bash
node scripts/check-mock.mjs
node scripts/check-checkout-mock.mjs
```

For live local checks, copy `.env.example` to `.env` and set a Salable API key:

```bash
cp .env.example .env
# edit .env and set SALABLE_API_KEY
node scripts/check-live.mjs
```

Only run live Checkout checks when you are ready to create a hosted Checkout URL in Salable Test Mode:

```bash
node scripts/check-checkout-live.mjs
```

## Deploy To Notion

Deploy with the Notion CLI:

```bash
ntn login
ntn workers deploy
ntn workers env set SALABLE_API_KEY=...
ntn workers capabilities list
ntn workers exec checkSalableConnection -d '{}'
```

See [`docs/DEPLOYMENT.md`](./docs/DEPLOYMENT.md) for the full workflow.

## Custom Agent Setup

1. Deploy the Worker.
2. Add the Worker tools to a Notion Custom Agent.
3. Paste the instructions from [`CUSTOM_AGENT_INSTRUCTIONS.md`](./CUSTOM_AGENT_INSTRUCTIONS.md).
4. Use prompts from [`test-prompts/`](./test-prompts/) to verify the flow.

## Demos

### Gold Tier Entitlement Demo

The Gold Tier demo checks whether the current Notion workspace has this Salable Entitlement:

```text
gold_tier_access
```

If access is missing, the agent can create the Product, Entitlement, and Plan, then create a hosted Checkout link using the workspace ID as both Owner and Grantee.

See [`docs/DEMO_FLOW.md`](./docs/DEMO_FLOW.md).

### Metered Prompt Demo

The metered prompt demo uses:

- access entitlement: `metered_prompt_access`
- metering entitlement: `prompt_usage_metering`
- meter slug: `prompt_character_blocks`
- billing unit: one usage unit per 1,000 prompt characters

The `salable-metered-prompt-demo` tool accepts `promptText`, returns only character counts and billed units, and records usage only when the workspace has `metered_prompt_access`.

See [`docs/METERED_PROMPT_DEMO.md`](./docs/METERED_PROMPT_DEMO.md).

## Security

- Never paste Salable API keys into Notion chats, tool inputs, docs, or source code.
- Store local keys only in `.env`.
- Store hosted keys only with `ntn workers env set SALABLE_API_KEY=...`.
- Do not commit `.env`, `.env.*`, `workers.json`, `dist/`, or `node_modules/`.
- Treat hosted Checkout URLs, portal URLs, webhook signing secrets, and Worker run logs as sensitive.

See [`docs/SECURITY_AND_SHARING.md`](./docs/SECURITY_AND_SHARING.md).

## SDK Caveat

This project currently targets `@notionhq/workers@0.1.0`. It does not use newer Worker APIs such as `worker.webhook`, `worker.database`, `worker.pacer`, or `hints.readOnlyHint`.

## GitHub Setup

After review, initialize and push this folder as its own repository:

```bash
git init
git add .
git commit -m "Initial Salable Notion Worker example"
git remote add origin git@github.com:Salable/salable-notion-worker.git
git branch -M main
git push -u origin main
```

Run `git status` before committing and confirm `.env`, `workers.json`, `dist/`, and `node_modules/` are not staged.

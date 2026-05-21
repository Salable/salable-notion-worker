# Salable Notion Worker Capabilities

This reference lists the capabilities currently enabled in the Salable Notion Worker.

## Syncs

| Sync | Source endpoint | Notion database | Purpose |
| --- | --- | --- | --- |
| `salableProductsBackfill` | `GET /api/products` | Salable Products | Product catalog visibility. |
| `salablePlansBackfill` | `GET /api/plans` | Salable Plans | Plan, entitlement, line item, and price visibility. |
| `salableEntitlementsBackfill` | `GET /api/entitlements` | Salable Entitlements | Feature access catalog visibility. |
| `salableSubscriptionsBackfill` | `GET /api/subscriptions` | Salable Subscriptions | Billing and license state visibility. |

## Core Read Tools

| Tool | Purpose |
| --- | --- |
| `checkSalableConnection` | Confirms the hosted Worker has a Salable API key and can make a low-risk read. |
| `salable-demo-product` | Checks `gold_tier_access` for the current Notion workspace ID. |
| `listSalableProducts` | Lists Product summaries. |
| `getSalableProduct` | Retrieves one Product. |
| `listSalablePlans` | Lists Plan summaries with expanded catalog context. |
| `getSalablePlan` | Retrieves one Plan with Entitlements, Line Items, Prices, and Currency Options. |
| `listSalableEntitlements` | Lists Entitlements. |
| `getSalableEntitlement` | Retrieves one Entitlement. |
| `checkSalableEntitlements` | Checks active Entitlements for a Grantee, optionally scoped by Owner. |
| `listSalableSubscriptions` | Lists Subscriptions. |
| `getSalableSubscription` | Retrieves one Subscription. |

## Expanded Read Tools

The Worker also exposes narrow read-only tools for the remaining safe Salable `GET` endpoint families.

| Resource family | Tools |
| --- | --- |
| AI Conversations | `listSalableAiConversations`, `getSalableAiConversation`, `listSalableAiMessages` |
| API Keys | `listSalableApiKeys`, `getSalableApiKey` |
| Carts | `listSalableCarts`, `getSalableCart` |
| Currency Options | `listSalableCurrencyOptions`, `getSalableCurrencyOption` |
| Events and Destinations | `listSalableEvents`, `getSalableEvent`, `listSalableEventAttempts`, `listSalableDestinations`, `getSalableDestination` |
| Grantees, Groups, Memberships | `listSalableGrantees`, `getSalableGrantee`, `listSalableGroups`, `getSalableGroup`, `listSalableMemberships`, `getSalableMembership` |
| Catalog internals | `listSalableLineItems`, `getSalableLineItem`, `listSalablePrices`, `getSalablePrice`, `listSalableTierTags`, `listSalableTiers`, `getSalableTier`, `listSalableMeters` |
| Owners | `listSalableOwners`, `getSalableOwner` |
| Payment and signing | `listSalablePaymentIntegrations`, `getSalablePaymentIntegration`, `listSalableSigningKeys` |
| Receipts | `listSalableReceipts`, `getSalableReceipt` |
| Subscription internals | `listSalableSubscriptionPlans`, `getSalableSubscriptionPlan`, `getSalableSubscriptionPlanLineItem` |
| Usage | `listSalableUsageRecords` |
| Webhooks | `listSalableWebhooks`, `getSalableWebhook` |

Secret-like fields are masked in admin-ish read responses, but outputs may still contain operational IDs.

## Catalog Write Tools

| Tool | Endpoint | Guard |
| --- | --- | --- |
| `createSalableProduct` | `POST /api/products` | Requires `initiatingActionContext`. |
| `createSalableEntitlement` | `POST /api/entitlements` | Requires `initiatingActionContext`; validates lowercase snake_case names. |
| `createSalableFlatRatePlan` | `POST /api/plans/save` | Requires `initiatingActionContext`; creates one recurring flat-rate Plan. |
| `setupSalableGoldTierDemo` | Product, Entitlement, and Plan endpoints | Requires `initiatingActionContext`; convenience setup for demo only. |
| `createSalableMeteredPromptPlan` | `POST /api/plans/save` | Requires `initiatingActionContext`; creates flat-rate plus metered Line Items. |
| `setupSalableMeteredPromptDemo` | Product, Entitlement, and Plan endpoints | Requires `initiatingActionContext`; creates Product, Entitlements, and metered prompt Plan. |

## Checkout And Subscription Lifecycle Tools

| Tool | Endpoint | Guard |
| --- | --- | --- |
| `createSalableQuickCheckoutLink` | `POST /api/checkout` | Requires `initiatingActionContext`; payment happens in hosted Checkout. |
| `cancelSalableSubscription` | `POST /api/subscriptions/{id}/cancel` | Requires `initiatingActionContext` and `confirm: "cancel subscription"`. |
| `disableSalableSubscriptionAutoRenew` | `PUT /api/subscriptions/{id}/auto-renew?status=disable` | Requires `initiatingActionContext` and `confirm: "disable auto renew"`. |
| `enableSalableSubscriptionAutoRenew` | `PUT /api/subscriptions/{id}/auto-renew?status=enable` | Requires `initiatingActionContext` and `confirm: "enable auto renew"`. |

## Metered Usage Tools

| Tool | Endpoint | Purpose |
| --- | --- | --- |
| `recordSalableUsage` | `POST /api/usage/record` | Generic usage recorder requiring idempotency key for billable writes. |
| `salable-metered-prompt-demo` | `GET /api/entitlements/check`, `POST /api/usage/record`, `GET /api/usage-records` | Checks workspace access, counts prompt characters, and records prompt character block usage. |
| `getSalablePromptUsage` | `GET /api/usage-records` | Reads current prompt character block usage for a workspace or owner. |

## Not Yet Implemented

The Worker intentionally does not yet expose broad destructive/admin operations such as deleting Products, Plans, Entitlements, Owners, Grantees, Groups, API Keys, Payment Integrations, or Webhooks. Add those one at a time only after defining exact confirmation text and safety rules.

# Understanding Salable In This Worker

This document explains the Salable concepts that the Salable Notion Worker exposes to Notion.

## Salable In One Sentence

Salable is a subscription billing and entitlement platform for SaaS products. It manages catalog configuration, hosted Checkout, Subscriptions, usage, and feature access on top of Stripe.

## Core Catalog Model

Salable models what you sell as a hierarchy:

```text
Product
  └─ Plan
      └─ Line Item
          └─ Price
              └─ Currency Option
```

### Product

A **Product** is the top-level container for a thing you sell, such as an app, add-on, or feature package. Product settings can control checkout defaults such as success URL, cancel URL, promo-code behavior, tax, address collection, and past-due entitlement behavior.

### Plan

A **Plan** is the purchasable unit. Plans belong to Products and can grant Entitlements. A Plan can combine multiple Line Items, such as a base fee plus seats or metered usage.

### Line Item

A **Line Item** describes one billing component inside a Plan. Salable supports flat-rate, per-seat, metered, and one-off billing patterns.

### Price And Currency Option

A **Price** defines interval and cadence, such as monthly or yearly. A **Currency Option** defines the amount for a currency, such as USD 49.00.

## Access Model

Salable separates who pays from who receives access.

### Owner

An **Owner** is the billing scope. It is usually an ID from your application, such as a user ID, team ID, organization ID, or workspace ID.

### Grantee

A **Grantee** is the entity that receives feature access. In the Gold Tier demo, the Notion workspace ID is used as the Grantee ID.

### Group And Membership

A **Group** contains Grantees for team or organization access. A **Membership** connects a Grantee to a Group.

## Entitlements

An **Entitlement** is a named feature permission, such as `gold_tier_access`. Plans grant Entitlements. Entitlement checks answer whether a Grantee has access.

The Gold Tier demo uses this entitlement:

```text
gold_tier_access
```

The Worker never treats a Plan name as the license check. It checks for the Entitlement returned by Salable.

## Purchase Flow

The hosted purchase flow is:

```text
Plan selected
  → Checkout URL created
  → User completes Stripe Checkout
  → Salable creates or updates Subscription state
  → Entitlement check returns access for the Grantee
```

For the Gold Tier demo, the Worker uses the Notion workspace ID as both Owner and Grantee unless the user chooses a different billing model.

## Operational Model

Salable also exposes operational resources:

- Carts and Cart Items for multi-Plan checkout.
- Subscriptions, Subscription Plans, and Subscription Plan Line Items.
- Receipts and invoices.
- Usage Records and Meters for metered billing.
- Webhooks, Events, Event Attempts, and Destinations.
- API Keys, Payment Integrations, Signing Keys, and Stripe account sessions.

The Worker currently exposes safe read-only tools for these resources and guarded write tools for selected operations.

## Metered Prompt Demo Model

The metered prompt demo uses a hybrid Plan:

- flat-rate base access,
- metered prompt character blocks.

The metered Line Item uses meter slug `prompt_character_blocks`. The Worker counts prompt characters and records one usage unit per 1,000 characters. This keeps invoices understandable while still reporting the exact character count to the user.

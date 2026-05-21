# How To Deploy The Salable Notion Worker To Notion

This guide shows you how to build, deploy, configure, and verify the Salable Notion Worker.

## Prerequisites

- Node.js 22+
- npm 10+
- Notion CLI installed as `ntn`
- Access to a Notion workspace with Workers enabled
- A Salable API key for the Salable account you want this Worker to use

## 1. Install And Build

From the repository root:

```bash
npm install
npm run build
```

## 2. Configure Local Live Checks

Create `.env`:

```bash
SALABLE_API_KEY=...
```

Run a live read check:

```bash
node scripts/check-live.mjs
```

Do not commit `.env`.

## 3. Deploy The Worker

Run from the repository root:

```bash
ntn login
ntn workers deploy
```

The CLI writes `workers.json`. Treat that file as local deployment state. Do not commit it for a reusable/shared copy.

## 4. Set Hosted Secrets

Set the Salable API key as a hosted Worker secret:

```bash
ntn workers env set SALABLE_API_KEY=...
```

Optional base URL override:

```bash
ntn workers env set SALABLE_BASE_URL=https://salable.app
```

## 5. Verify Capabilities

```bash
ntn workers capabilities list
ntn workers exec checkSalableConnection -d '{}'
```

Expected `checkSalableConnection` result:

- `configured: true`
- `ok: true`
- `source: salable_api`

## 6. Trigger Syncs

```bash
ntn workers sync trigger salableProductsBackfill
ntn workers sync trigger salablePlansBackfill
ntn workers sync trigger salableEntitlementsBackfill
ntn workers sync trigger salableSubscriptionsBackfill
ntn workers sync status --no-watch
```

Expected status: all syncs healthy.

## 7. Connect To A Custom Agent

In Notion:

1. Open or create a Custom Agent.
2. Open **Tools and access**.
3. Add the deployed Salable Notion Worker tools.
4. Paste the instructions from `CUSTOM_AGENT_INSTRUCTIONS.md`.
5. Start with manual runs before adding triggers.

## Deployment Safety

- Deploy only when the user asks.
- Never deploy with uncommitted secrets in source files.
- Never paste API keys into tool inputs or Notion chat.
- Treat Worker run logs as sensitive because they may include hosted Checkout URLs.

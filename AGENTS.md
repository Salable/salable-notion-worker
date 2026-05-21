# AGENTS.md: Salable Notion Worker

Guidance for coding agents working in this repository.

## Project Summary

The Salable Notion Worker is an example Notion Worker integration for the Salable REST API at `https://salable.app`. It demonstrates how Notion Custom Agents can inspect Salable account state, create catalog objects, start hosted Checkout, check Entitlements, record metered usage, and perform guarded subscription lifecycle actions.

Current capabilities include:

- Salable catalog syncs for Products, Plans, Entitlements, and Subscriptions.
- Read-only tools for safe Salable `GET` endpoint families.
- Guarded catalog creation tools for Products, Entitlements, flat-rate Plans, and metered prompt Plans.
- Hosted Checkout link creation.
- Workspace license checks for the `gold_tier_access` demo Entitlement.
- Metered prompt billing demo using `prompt_character_blocks` usage.
- Guarded subscription lifecycle tools for cancel, disable auto-renew, and enable auto-renew.

## Read These First

Before making changes, read:

1. `README.md` — project overview and current capability list.
2. `RUNBOOK.md` — local checks, hosted commands, and deployment workflow.
3. `CUSTOM_AGENT_INSTRUCTIONS.md` — recommended Notion Custom Agent instructions.
4. `SHARING_AUDIT.md` — files to exclude before sharing.
5. `docs/README.md` — documentation index.

## Source Layout

```text
src/index.ts                      # Worker sync/tool registration only
src/salable/client.ts             # Salable HTTP client, env handling, masking
src/salable/read-resources.ts     # descriptor-driven read-only endpoint wrappers
src/salable/catalog-writes.ts     # guarded Product/Entitlement/Plan writes
src/salable/subscription-writes.ts# guarded subscription lifecycle writes
src/salable/usage.ts              # metered usage and prompt demo helpers
src/salable/demo.ts               # workspace Gold Tier entitlement demo
src/notion/schemas.ts             # Notion sync schemas
src/notion/mappers.ts             # Salable objects -> Notion properties
```

Keep `src/index.ts` thin. Put Salable API behavior in `src/salable/*` and Notion mapping behavior in `src/notion/*`.

## SDK Constraints

This project uses `@notionhq/workers@0.1.0`.

Available baseline APIs:

- `new Worker()`
- `worker.sync(...)`
- `worker.tool(...)`
- `worker.automation(...)`
- `worker.oauth(...)`
- schema helpers from `@notionhq/workers/schema`
- property builders from `@notionhq/workers/builder`
- JSON schema helper `j` from `@notionhq/workers`

Do not assume these are available unless the SDK is deliberately upgraded and verified:

- `worker.database(...)`
- `worker.webhook(...)`
- `worker.pacer(...)`
- `worker.aiConnector(...)`
- tool `hints.readOnlyHint`

If you upgrade the SDK, update `README.md`, `RUNBOOK.md`, `docs/DEPLOYMENT.md`, and this file.

## Secrets And Local State

Never commit secrets or local deployment state.

Do not share or commit:

- `.env`
- `.env.*`
- `workers.json`
- `dist/`
- `node_modules/`
- run logs
- Checkout URLs
- portal URLs
- webhook signing secrets

Local setup uses `.env`:

```bash
SALABLE_API_KEY=...
```

Hosted setup uses Notion Worker secrets:

```bash
ntn workers env set SALABLE_API_KEY=...
```

The API key must never be passed as a tool input or pasted into Notion chat.

## Local Checks

Run from the repository root:

```bash
npm install
npm run build
node scripts/check-mock.mjs
node scripts/check-checkout-mock.mjs
```

With a local `.env`:

```bash
node scripts/check-live.mjs
```

Only create live Test Mode Checkout links when explicitly needed:

```bash
node scripts/check-checkout-live.mjs
```

## Deployment Workflow

Only deploy when the user asks.

Run from the repository root:

```bash
npm run build
ntn login
ntn workers deploy
ntn workers env set SALABLE_API_KEY=...
ntn workers capabilities list
ntn workers exec checkSalableConnection -d '{}'
```

Initial sync trigger commands:

```bash
ntn workers sync trigger salableProductsBackfill
ntn workers sync trigger salablePlansBackfill
ntn workers sync trigger salableEntitlementsBackfill
ntn workers sync trigger salableSubscriptionsBackfill
ntn workers sync status --no-watch
```

## Tool Implementation Rules

- Define one narrow job per tool.
- Return structured JSON, not prose-only strings.
- Prefer exact retrieve/list APIs before broad search behavior.
- Keep mock mode working when practical.
- Mask secret-like fields in admin or integration responses.
- Do not create a generic arbitrary Salable API proxy tool.

For write-capable tools:

- Require `initiatingActionContext` with only `userId` and `workspaceId`.
- Validate workspace ID against `context.notion.users.me()` when available.
- Treat `userId` as agent-supplied audit context, not cryptographic identity.
- Require exact confirmation text for destructive lifecycle operations.
- Require idempotency keys for billable usage recording.
- Return before/after summaries where possible.
- Prefer hosted Checkout or Portal flows over direct irreversible mutation.

## Documentation Rules

Update docs when capability surface changes:

- `README.md` for user-facing overview.
- `RUNBOOK.md` for commands and operational checks.
- `CUSTOM_AGENT_INSTRUCTIONS.md` for agent behavior.
- `docs/CAPABILITIES.md` for sync/tool coverage.
- `docs/DEPLOYMENT.md` for deployment changes.
- `docs/METERED_PROMPT_DEMO.md` for metered billing changes.
- `SHARING_AUDIT.md` for shareability and secret handling.

## Git Notes

Do not commit unless explicitly asked. Before committing, inspect `git status`, `git diff`, and recent log. Stage only intended files and never commit `.env`, `workers.json`, `dist/`, or `node_modules/`.

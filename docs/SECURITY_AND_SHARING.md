# Security And Sharing

This document explains how to keep the Salable Notion Worker safe to share and operate.

## Secrets

The only local file that should contain a Salable API key is:

```text
.env
```

Hosted deployments should store the key as a Notion Worker secret:

```bash
ntn workers env set SALABLE_API_KEY=...
```

Never put API keys in:

- source files,
- Markdown docs,
- Notion pages,
- Custom Agent instructions,
- Worker tool inputs,
- run logs.

## Files To Exclude

Do not share or commit:

```text
.env
.env.*
workers.json
dist/
node_modules/
```

`workers.json` contains Notion workspace and Worker deployment IDs. These are not API keys, but they are workspace-specific.

## Runtime Outputs

Treat these outputs as sensitive operational data:

- hosted Checkout URLs,
- portal URLs,
- webhook signing secrets,
- API key records,
- signing key records,
- Worker run logs.

The Worker masks secret-like fields in admin-ish read tools, but operational IDs can still appear in results.

## Write Tool Guards

All write tools require `initiatingActionContext` with only:

- `userId`
- `workspaceId`

Subscription lifecycle tools also require exact confirmation text:

- `cancel subscription`
- `disable auto renew`
- `enable auto renew`

## Sharing Checklist

Before sharing this project:

1. Confirm `.env` is absent from the shared copy.
2. Confirm `workers.json` is absent from the shared copy.
3. Confirm `dist/` and `node_modules/` are absent.
4. Run a secret scan or at minimum search for `SALABLE_API_KEY`, `sk_live`, `sk_test`, `ntn_`, `whsec_`, `cs_test_`, and hosted Checkout URLs.
5. Read `../SHARING_AUDIT.md`.

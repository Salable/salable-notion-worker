# Sharing Audit: Salable Notion Worker

Source date: 2026-05-20

## Summary

This repository is designed to be shared as an example Salable Notion Worker. The Salable API key belongs only in local `.env` for development and in Notion Worker secrets for hosted runtime.

## Do Not Share Or Commit

Exclude these files and directories:

```text
.env
.env.*
workers.json
dist/
node_modules/
run-logs/
*.log
```

Why:

- `.env` and `.env.*` may contain `SALABLE_API_KEY`.
- `workers.json` contains Notion deployment state such as workspace ID and Worker ID. These are not API keys, but they are workspace-specific IDs.
- `dist/` and `node_modules/` are generated artifacts.
- run logs may contain Checkout URLs or operational IDs.

## Share-Safe Source Files

These files are intended to be shareable:

```text
package.json
package-lock.json
tsconfig.json
README.md
RUNBOOK.md
AGENTS.md
CUSTOM_AGENT_INSTRUCTIONS.md
SHARING_AUDIT.md
docs/**/*.md
test-prompts/**/*.md
scripts/*.mjs
src/**/*.ts
.env.example
.gitignore
```

The source files use:

- placeholder examples such as `plan_...` and `sub_...`,
- mock IDs such as `plan_mock_pro_monthly`,
- generated local test owner prefixes such as `owner_notion_worker_<timestamp>`.

These are not real credentials. Mock IDs are intentionally fake fixtures used for local no-secret checks.

## Secret Handling Rules

- Never paste a Salable API key into Notion chat, docs, source code, or tool input.
- Store local keys only in `.env`.
- Store hosted keys only with `ntn workers env set SALABLE_API_KEY=...`.
- Do not commit `workers.json` unless the repository is intentionally tied to one deployed Notion workspace.
- Treat hosted Checkout URLs, portal URLs, Worker run logs, and webhook signing secrets as sensitive operational data.

## Audit Result

Current audit result:

- Salable API key storage: local `.env` only.
- Hosted Salable API key storage: Notion Worker secret only.
- Local deployment IDs: `workers.json` only.
- Source and docs: no real Salable API key found.
- Source and docs: contain fake mock IDs and placeholder IDs only, except for local deployment state in `workers.json`.

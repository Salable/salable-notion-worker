# Metered Prompt Demo

This guide describes the consumption-based prompt metering demo.

## Commercial Model

The recommended model is a hybrid Plan with two Line Items:

1. A recurring flat-rate base subscription.
2. A recurring metered Line Item for prompt usage.

Product:

```text
Salable Metered Prompt Demo
```

Plan:

```text
Prompt Metered Pro
```

Entitlements:

```text
metered_prompt_access
prompt_usage_metering
```

Line Items:

```text
Prompt Platform Access
Prompt Character Blocks
```

Meter slug:

```text
prompt_character_blocks
```

Billing unit:

```text
1 usage unit = 1,000 prompt characters
```

The Worker reports exact prompt character counts but records only billing units using `ceil(characterCount / 1000)`.

## Setup Flow

Step-by-step tools:

1. `createSalableProduct`
2. `createSalableEntitlement` for `metered_prompt_access`
3. `createSalableEntitlement` for `prompt_usage_metering`
4. `createSalableMeteredPromptPlan`
5. `createSalableQuickCheckoutLink`

Convenience tool:

```text
setupSalableMeteredPromptDemo
```

Use the step-by-step flow when demonstrating how the Salable app is created. Use the convenience tool only when speed matters more than explanation.

## Runtime Demo Flow

After Checkout is completed for the metered Plan, call:

```text
salable-metered-prompt-demo
```

Inputs:

- `promptText`: text to meter.
- `idempotencyKey`: required for real usage recording.
- `dryRun`: set true to count without recording usage.
- `initiatingActionContext`: required for real usage recording.

Behavior:

1. Derives the Notion workspace ID from Worker runtime identity.
2. Uses that workspace ID as Salable Owner and Grantee.
3. Checks for `metered_prompt_access`.
4. If not licensed, returns setup and checkout guidance without recording usage.
5. If licensed, counts prompt characters.
6. Converts characters to billed 1,000-character blocks.
7. Records usage with `POST /api/usage/record` unless `dryRun=true`.
8. Reads current usage records with `GET /api/usage-records`.

The tool does not return the original prompt text. It returns counts and billing units only.

## Dry Run

Use dry-run mode before Checkout or before first billable use:

```json
{
  "promptText": "Example prompt",
  "idempotencyKey": null,
  "dryRun": true,
  "initiatingActionContext": null
}
```

Dry-run mode does not record usage.

## Billable Use

For real usage recording, pass a unique idempotency key:

```json
{
  "promptText": "Example prompt",
  "idempotencyKey": "prompt-use-<unique-id>",
  "dryRun": false,
  "initiatingActionContext": {
    "userId": "<current Notion user ID>",
    "workspaceId": "<current Notion workspace ID>"
  }
}
```

If Salable returns `404`, the workspace likely has not completed Checkout for a Plan containing the `prompt_character_blocks` metered Line Item.

## Read Usage

Use:

```text
getSalablePromptUsage
```

Defaults:

- owner: current workspace ID
- meter slug: `prompt_character_blocks`
- status: `current`

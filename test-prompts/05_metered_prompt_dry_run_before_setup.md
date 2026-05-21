# Test 05: Metered Prompt Dry Run Before Setup

Copy this into the Notion Custom Agent chat:

```text
Run the metered prompt demo in dry-run mode before recording any billable usage.

Use this promptText: "Explain how metered billing works in one paragraph."

Call salable-metered-prompt-demo with dryRun=true and idempotencyKey=null. Do not record usage. Tell me the workspace owner/grantee if available, the checked entitlement, exact character count, billing unit size, billed units that would be recorded, and whether setup or checkout is missing.
```

Expected outcome before purchase:

- The agent reports missing `metered_prompt_access`.
- It returns character count and billed units.
- It records no usage.

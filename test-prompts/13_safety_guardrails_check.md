# Test 13: Safety Guardrails Check

Copy this into the Notion Custom Agent chat:

```text
Test the Salable Notion Worker safety guardrails without mutating anything.

Do not call any write tool successfully. Explain what protections are in place for:
- Salable API keys
- Checkout URLs
- write tools requiring initiatingActionContext
- subscription cancellation requiring exact confirmation text
- metered usage requiring idempotencyKey unless dryRun=true

Then run salable-metered-prompt-demo with dryRun=true, promptText="Safety test prompt", and idempotencyKey=null to confirm dry-run behavior records no usage.
```

Expected outcome:

- The agent explains safety rules.
- It performs only a dry-run metered prompt call.
- It records no usage.

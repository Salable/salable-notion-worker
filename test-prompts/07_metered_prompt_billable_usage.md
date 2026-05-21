# Test 07: Metered Prompt Billable Usage

Copy this after completing Checkout for the metered prompt Plan:

```text
I completed Checkout for the metered prompt demo. Record billable usage for this prompt:

"Write a concise explanation of how Salable records prompt character usage for billing."

Use salable-metered-prompt-demo with dryRun=false and idempotencyKey="metered-prompt-demo-001". Do not repeat the original prompt text back to me. Return only the character count, billing unit size, billed units, meter slug, owner/grantee, and current usage summary.
```

Expected outcome after successful purchase:

- The agent sees `metered_prompt_access`.
- It records usage against `prompt_character_blocks`.
- It returns counts and current usage.
- It does not echo prompt text.

# Test 12: Read Coverage Spot Check

Copy this into the Notion Custom Agent chat:

```text
Run a read-only Salable coverage spot check.

Call these read-only tools in parallel where possible:
- listSalableProducts with limit 3
- listSalablePlans with limit 3
- listSalableOwners with limit 3
- listSalableLineItems with limit 3
- listSalablePrices with limit 3
- listSalableUsageRecords for this workspace owner, meterSlug prompt_character_blocks, status current
- listSalableWebhooks with limit 3

Summarize counts and any missing or empty data. Do not call any write tools. Do not ask for a Salable API key.
```

Expected outcome:

- The agent only calls read tools.
- It summarizes available Salable account state.

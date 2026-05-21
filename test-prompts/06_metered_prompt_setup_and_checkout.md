# Test 06: Metered Prompt Setup And Checkout

Copy this into the Notion Custom Agent chat:

```text
Create the Salable metered prompt demo setup step by step, then create Checkout.

Use this commercial model:
- Product: Salable Metered Prompt Demo
- Plan: Prompt Metered Pro
- Entitlement 1: metered_prompt_access
- Entitlement 2: prompt_usage_metering
- Flat-rate line item: Prompt Platform Access
- Flat-rate line item slug: prompt_platform_access
- Metered line item: Prompt Character Blocks
- Metered line item slug: prompt_character_blocks
- Meter slug: prompt_character_blocks
- Currency: USD
- Interval: month
- Interval count: 1
- Base amount: 4900
- Metered unit amount: 1 per prompt character

Create the Product, both Entitlements, and the metered Plan using Worker tools. Prefer the step-by-step tools so I can see how the Salable app is built. Only use setupSalableMeteredPromptDemo if a step-by-step tool cannot complete the setup.

After the Plan exists, create a hosted Checkout link with owner and grantee set to this workspace ID. Include initiatingActionContext with exactly userId and workspaceId for every write.

Return the Product ID, Entitlement IDs, Plan ID, meter slug, and Checkout URL. Tell me to complete Checkout before we record billable prompt usage.
```

Expected outcome:

- The agent creates or reuses the metered Product and Entitlements.
- It creates a Plan with flat-rate and metered Line Items.
- It creates Checkout for the workspace owner/grantee.

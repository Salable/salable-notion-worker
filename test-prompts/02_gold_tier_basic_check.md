# Test 02: Gold Tier Basic Check

Copy this into the Notion Custom Agent chat:

```text
Run the Salable Gold Tier demo for this workspace.

Call salable-demo-product with no input. Do not provide a grantee ID manually. Tell me whether this workspace is on Gold Tier or Basic Tier. Include the checked entitlement, the workspace grantee ID if available, and the next step if setup or checkout is missing.
```

Expected outcome before purchase:

- The agent calls `salable-demo-product` first.
- It uses the Worker runtime workspace ID as the grantee.
- It reports Basic Tier if `gold_tier_access` is missing.

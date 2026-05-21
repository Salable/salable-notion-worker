# Test 04: Verify Gold Tier After Checkout

Copy this after completing Checkout:

```text
I completed Checkout for the Gold Tier demo. Verify access now.

Call salable-demo-product again. If needed, also list subscriptions for this workspace owner and check entitlements for this workspace grantee. Tell me whether gold_tier_access is now present. Include the grantee ID, subscription evidence if available, and a concise Gold Tier or Basic Tier status.
```

Expected outcome after successful purchase:

- The agent reports Gold Tier.
- It sees `gold_tier_access` in the entitlement check.

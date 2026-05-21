# Test 10: Resume Subscription Auto-Renew

Use this only on a test-mode subscription you are comfortable changing.

Copy this into the Notion Custom Agent chat:

```text
Resume auto-renew for a subscription that is set to cancel at period end.

First list subscriptions for this workspace owner and show me subscription candidates with cancelAtPeriodEnd=true. Ask me which subscription ID to use if there is more than one. After I confirm the exact subscription ID, call enableSalableSubscriptionAutoRenew with confirm="enable auto renew" and initiatingActionContext containing only userId and workspaceId.

Before calling the write tool, summarize the before state. After the tool returns, summarize the after state.
```

Expected outcome:

- The agent uses `enableSalableSubscriptionAutoRenew` with exact confirmation text.
- The after state should show auto-renew resumed if Salable permits it.

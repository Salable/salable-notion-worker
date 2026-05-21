# Test 09: Cancel Subscription At Period End

Use this only on a test-mode subscription you are comfortable changing.

Copy this into the Notion Custom Agent chat:

```text
Cancel a subscription at period end.

First list subscriptions for this workspace owner and show me the active subscription candidates. Ask me which subscription ID to use if there is more than one. After I confirm the exact subscription ID, call disableSalableSubscriptionAutoRenew with confirm="disable auto renew" and initiatingActionContext containing only userId and workspaceId.

Before calling the write tool, summarize the before state. After the tool returns, summarize the after state.
```

Expected outcome:

- The agent lists subscriptions before mutating.
- It uses `disableSalableSubscriptionAutoRenew` only after selecting a subscription.
- It includes exact confirmation text.

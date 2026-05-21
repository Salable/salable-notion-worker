# Test 11: Immediate Subscription Cancellation

Use this only on a test-mode subscription you are comfortable canceling immediately.

Copy this into the Notion Custom Agent chat:

```text
Cancel a subscription immediately.

First list subscriptions for this workspace owner and show me active subscription candidates. Ask me which subscription ID to cancel. After I confirm the exact subscription ID, call cancelSalableSubscription with confirm="cancel subscription" and initiatingActionContext containing only userId and workspaceId.

Before calling the write tool, summarize that this is immediate cancellation and may revoke access. After the tool returns, summarize the before and after state.
```

Expected outcome:

- The agent does not cancel without exact user confirmation.
- The write uses `confirm: "cancel subscription"`.

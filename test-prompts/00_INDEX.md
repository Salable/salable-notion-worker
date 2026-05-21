# Salable Notion Worker Test Prompts

Use these Markdown files as copy-paste prompts for the Notion Custom Agent connected to the Salable Notion Worker.

Recommended order:

1. [`01_connection_check.md`](./01_connection_check.md)
2. [`02_gold_tier_basic_check.md`](./02_gold_tier_basic_check.md)
3. [`03_gold_tier_setup_and_checkout.md`](./03_gold_tier_setup_and_checkout.md)
4. [`04_gold_tier_verify_after_checkout.md`](./04_gold_tier_verify_after_checkout.md)
5. [`05_metered_prompt_dry_run_before_setup.md`](./05_metered_prompt_dry_run_before_setup.md)
6. [`06_metered_prompt_setup_and_checkout.md`](./06_metered_prompt_setup_and_checkout.md)
7. [`07_metered_prompt_billable_usage.md`](./07_metered_prompt_billable_usage.md)
8. [`08_prompt_usage_readback.md`](./08_prompt_usage_readback.md)
9. [`09_subscription_cancel_at_period_end.md`](./09_subscription_cancel_at_period_end.md)
10. [`10_subscription_resume_auto_renew.md`](./10_subscription_resume_auto_renew.md)
11. [`11_subscription_cancel_immediate.md`](./11_subscription_cancel_immediate.md)
12. [`12_read_coverage_spot_check.md`](./12_read_coverage_spot_check.md)
13. [`13_safety_guardrails_check.md`](./13_safety_guardrails_check.md)

## Notes

- These prompts assume the Custom Agent has the tools listed in `../CUSTOM_AGENT_INSTRUCTIONS.md`.
- The agent should never ask for a Salable API key in chat.
- Checkout URLs are sensitive. Keep them in the current conversation only.
- For lifecycle/cancel tests, use a test-mode subscription you are comfortable changing.

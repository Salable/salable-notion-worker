# Test 08: Prompt Usage Readback

Copy this into the Notion Custom Agent chat:

```text
Show current prompt character usage for this workspace.

Use getSalablePromptUsage. Default to this workspace ID as owner, meterSlug prompt_character_blocks, and status current. Summarize the current usage record count and any notes. Do not ask for a Salable API key.
```

Expected outcome:

- The agent calls `getSalablePromptUsage`.
- It returns current usage for `prompt_character_blocks`.

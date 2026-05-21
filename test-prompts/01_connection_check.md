# Test 01: Connection Check

Copy this into the Notion Custom Agent chat:

```text
Check whether the Salable Notion Worker is connected correctly.

Use checkSalableConnection. Tell me whether the hosted Worker has a Salable API key configured, whether the low-risk products probe succeeded, and whether the source is salable_api or mock. Do not ask me for an API key and do not print any secrets.
```

Expected outcome:

- The agent calls `checkSalableConnection`.
- It reports `configured=true`, `ok=true`, and `source=salable_api` for hosted use.
- It does not expose any secret.

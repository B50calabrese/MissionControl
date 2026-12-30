---
name: log-asset
description: >-
  Use when recording a missing or requested visual, audio, or static asset in
  `.mission-control/ASSETS.md` using the required parser-compatible format.
---

# Log Asset

## Entry Format

Append to `.mission-control/ASSETS.md` using this exact structure:

```markdown
## <id> — <Title>

- **id**: <kebab-case-id>
- **title**: <Title>
- **target_path**: <repo-relative-path>
- **dimensions**: <WxH or format>
- **style_notes**: <concise style direction>
- **placeholder_wired**: <true|false>
- **status**: <requested|in-progress|done>

<Optional notes, references, or links>
```

## Rules

- `id` must be unique kebab-case and match the `## <id> — <Title>` heading.
- `target_path` must be repo-relative (no leading `./` or absolute path).
- `placeholder_wired` is boolean `true` or `false`.
- `status` must be one of `requested`, `in-progress`, or `done`.
- Preserve existing entries; run `mc-validate` or `mc-audit-assets` to verify.

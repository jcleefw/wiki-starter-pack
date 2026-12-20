---
name: check
description: "Run the wiki checks and explain each problem in plain words. Changes nothing. Use when the user says \"check\" or \"check the wiki\"."
---

# /check

The script finds the problems. You explain them. Run every command from the wiki root.

## Steps

1. Run `node scripts/check.mjs`, or `node scripts/check.mjs --knowledge-area <knowledge-area>` when the user names one.
2. If it prints `check: clean`, say so. Stop.
3. Group the findings by file. For each, say in plain words what is wrong and who fixes it:
   - **A page, `index.md` or `log.md`:** only an ingest run changes these. If no source changed, the ingest skill's fix run fixes them. Tell the user which page and which rule.
   - **A source or `sources/ADDED.md`:** the add step fixes it, with `--replace` for a new version of the source.

## Never

- Edit any file. Check only reports.

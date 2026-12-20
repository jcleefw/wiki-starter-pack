---
title: Ingest follow-ups at the block limit
status: active
owner: Builder
updated: 2026-12-20
---

# Ingest follow-ups at the block limit

A pack extension, behind a feature flag, off by default.

## Why

- At the block limit, the ingest skill stops and holds the lock until a person steps in.
- A person does not watch an ingest run. In the nodejs/TSC rerun, groups stopped and waited.

## What changes

| Part | Where | Does |
|---|---|---|
| Flag | `wiki.config.json`, `ingest.followUps`, default off | Turns the extension on |
| Follow-ups file | `knowledge-areas/<knowledge-area>/follow-ups.md` | One row per open block: page, problem, rule, branch |
| `ingest.mjs finish` | `scripts/ingest.mjs` | At the block limit, writes the last open blocks as rows, then commits as usual |
| Ingest skill | `.agents/skills/ingest/SKILL.md` | With the flag on, the block limit leads to finish, not a stop |
| Merge hook | `.githooks/pre-merge-commit` | Refuses a merge into main while the branch has open rows |
| PR check | `.github/workflows/` | Fails the pull request check while the branch has open rows |

## Rules the design keeps

- Scripts write and read the rows. The page writer fixes a row's problem in a fix run.
- A fix run that passes review closes the rows it fixed.
- With the flag off, the skill stops at the block limit, as today.

## Open questions

- A PR check blocks a merge only with branch protection. Without it, the check shows red and the merge still goes through.
- Whether a row closes by review alone, or the user also confirms.
- Where the flag sits among the other feature flags.

## Test

- Rerun the nodejs/TSC ingest with the flag on. The groups that stopped finish, and their open blocks become rows.
- A local merge into main with an open row is refused.

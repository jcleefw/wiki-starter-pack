---
title: Grouped ingest
status: active
owner: Builder
created: 2026-12-20
updated: 2026-12-20
decisions: workshop/decisions.md#ingest-and-pages
---

# Plan: grouped ingest

## Why

- The nodejs/TSC test run fed every changed source to one page writer.
- The reviewer blocked twice and agreed on the last review the skill allows. See [the run notes](../../tests/nodejs-tsc/runs/2026-12-20.md).
- A team's first ingest of its backlog has the same shape, on day one.

## What changes

| Part | Now | After |
|---|---|---|
| `ingest.mjs start` | Lists every changed source | Also prints the sources in groups, oldest first |
| `wiki.config.json` | No group setting | `ingest.groupSize`: the most sources in one group |
| Ingest skill, steps 3 to 6 | Fact finder, page writer and reviewer run once | They run once per group, in order |
| Reviewer input | Every page changed since start | Only the pages changed since the last verdict, printed by `ingest.mjs` |
| `ingest.mjs finish` | One commit | Unchanged |

## Rules the design keeps

- Oldest group first, so a later source can settle an older fact (`NEWER_SETTLES`).
- An ingest smaller than the group size is one group, and runs as today.
- The block limit counts per group. A group that hits it stops the run, and the lock stays.
- `finish` still refuses when a page changed after the last verdict.

## Open questions

- The default group size. Settle it on a rerun of the nodejs/TSC test.
- Groups follow file name order, which is oldest first only when names start with a date. Revisit if a test wiki's names do not.
- Whether a stopped run can resume from its failed group, or must start again.

## Test

1. Add unit tests for the groups `start` prints and for the reviewer's page list.
2. Rerun the nodejs/TSC ingest on a fresh wiki in `../wiki-tests/`.
3. Compare the blocks per group with the earlier run, in new run notes.

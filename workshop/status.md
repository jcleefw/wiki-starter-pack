---
title: Status
status: active
owner: Builder
updated: 2026-12-22
plans: [workshop/plans/rebuild.md, workshop/plans/pack-folders.md]
---

# Status

Open work only. Decisions are in [decisions.md](decisions.md).

The repo is rebuilt one part per pull request. The branches `restructure` and `phase-5-tests` are parts bins: take a part from them, fit it to the goal in [AGENTS.md](../AGENTS.md), and open a small pull request. The parts, the phase 5 core list, the gaps from `restructure` and the story shape are in [plans/rebuild.md](plans/rebuild.md).

## To discuss

| Item | Owner |
|---|---|
| A wiki may read learnings from the public starter repo, and each pack rule names its learning. This conflicts with the `restructure` row "A wiki never fetches from the starter repo", which may narrow to fixes only. | Builder |
| Whether the `status.md` trim moves to root `scripts/`, which depends on whether every pack ships a `status.md`. Decide at the pack folders part. | Builder |
| The open questions in `workshop/status.md` on `restructure`. Each returns with its part. | Builder |
| Other harnesses, essentials only: how a harness other than Claude Code turns on the guard and asks the start-up questions (the user's role and name). Today only `.claude/settings.json` does both, and others need `guard.mjs install` by hand. | Builder |

## Loose ends

| Item | Owner |
|---|---|
| Pull requests #1 (`restructure`) and #2 (`phase-5-tests`) are still open. Closing them is the user's call. | Builder |
| The discuss hook on `restructure` turns on only for the word "discuss", not for "discussion mode". Fix it when the hook returns as a personal option. | Builder |

## Next

| Step | Owner |
|---|---|
| How a repo extension in `extensions/<name>/` gets turned on. The people file is the first candidate. | Builder |
| Pack guard for roles: refuse a reader's commit, and refuse a maintainer's commit of a file only a builder may change. Later, with the pack guard. | Builder |
| Write the setup-change rule and the correction loop, with its role-based record step, into the pack `AGENTS.md`. Both are decided. Later, with the pack folders. | Builder |
| Decision trim: flag long, overlapping and dead-path rows in `decisions.md`, and the `decision-trim` skill. Not carried over from `restructure`, so nothing warns as the file grows. Watch until it lands. | Builder |
| Pack folders and `README.md`: the tree and build order are in [plans/pack-folders.md](plans/pack-folders.md). The several-knowledge-areas question is the first step. | Builder |
| `add` and redaction. | Builder |
| The ingest loop with reviewer and footnotes. | Builder |
| `ask`. | Builder |
| Stories from the phase 5 run notes on `phase-5-tests`. The plan's table "Becomes a learning" lists them. | Builder |

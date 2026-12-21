---
title: Status
status: active
owner: Builder
updated: 2026-12-22
plans: [workshop/plans/rebuild.md]
---

# Status

Open work only. Decisions are in [decisions.md](decisions.md).

The repo is rebuilt one part per pull request. The branches `restructure` and `phase-5-tests` are parts bins: take a part from them, fit it to the goal in [AGENTS.md](../AGENTS.md), and open a small pull request. The parts, the phase 5 core list and the story shape are in [plans/rebuild.md](plans/rebuild.md).

## To discuss

| Item | Owner |
|---|---|
| A wiki may read learnings from the public starter repo, and each pack rule names its learning. This conflicts with the `restructure` row "A wiki never fetches from the starter repo", which may narrow to fixes only. | Builder |
| The open questions in `workshop/status.md` on `restructure`. Each returns with its part. | Builder |
| Other harnesses, essentials only: how a harness other than Claude Code turns on the guard and asks for `USER_NAME`. Today only `.claude/settings.json` does both, and others need `guard.mjs install` by hand. | Builder |

## Gaps from restructure

What the rebuild lacks. Each returns as its own small pull request, not on the `learnings` branch. Paths are on `restructure`, under `working-styles/default/scripts/`.

| Gap | Where it was | Notes |
|---|---|---|
| Decision rows must be newest first within a table, and the commit is refused if not | `decisions-check.mjs`, code `DECISIONS_ORDER` | |
| Warn on a row over 300 characters, on an edited or removed row, on a branch with no decision row, and on wording shared by a decision row and a status line | `decisions-check.mjs` | Rules `DECISION_PLAIN` and `UPDATE_RECORDS` have no check here |
| Refuse a row that reports a conversation or holds two or more dates | `diary-check.mjs`, codes `DIARY_SAID` and `DIARY_DATES` | Backs the story `update-records` |
| Block counts in plan files | `plan-check.mjs` | Backs `NO_COUNTS` |
| Flag long, overlapping or dead-path decision rows | `decisions-trim.mjs` and the `decision-trim` skill | |
| A changed decision row takes the date of the change | Not on `restructure`. New this session. | Rule is in `AGENTS.md` with no check |
| Stale references in `learnings/`: branches, dates, commits, rows | Not on `restructure`. New this session. | The user has not yet said yes to building it |
| A push to `main` is refused, with or without host protection | Not on `restructure`. New this session. | The user has not yet said yes to building it |
| The rest of `restructure`: its `AGENTS.md` rules, skills and checks, compared with this branch | Not compared | Done by listing each rule with no check here |

## Loose ends

| Item | Owner |
|---|---|
| Pull requests #1 (`restructure`) and #2 (`phase-5-tests`) are still open. Closing them is the user's call. | Builder |
| The discuss hook on `restructure` turns on only for the word "discuss", not for "discussion mode". Fix it when the hook returns as a personal option. | Builder |

## Next

| Step | Owner |
|---|---|
| How a repo extension in `extensions/<name>/` gets turned on. Decide when the first one arrives. | Builder |
| On branch `rebuild-2`: move the `Reason:` clauses of the four working-style rules into stories in `learnings/`. Fill each story's "Not recorded" headings with the real history from the user. | Builder |
| Turn `decisions.md` into the index of stories, and write the script that checks each `AGENTS.md` rule's summary against its story's. Decide where the script lives when it is built. | Builder |
| The pack's role list and people file. The profile's `USER_TYPE` values are a workshop default for now. | Builder |
| Pack folders and `README.md`. | Builder |
| `add` and redaction. | Builder |
| The ingest loop with reviewer and footnotes. | Builder |
| `ask`. | Builder |
| `learnings/` with the first stories, written from the phase 5 run notes on `phase-5-tests`. | Builder |

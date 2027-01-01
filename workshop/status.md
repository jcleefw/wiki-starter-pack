---
title: Status
status: active
owner: Builder
updated: 2027-01-01
plans: [workshop/plans/rebuild.md, workshop/plans/pack-folders.md]
---

# Status

Open work only. Decisions are in [decisions.md](decisions.md).

The repo is rebuilt one part per pull request. The branches `restructure` and `phase-5-tests` are parts bins: take a part from them, fit it to the goal in [AGENTS.md](../AGENTS.md), and open a small pull request. The parts, the phase 5 core list, the gaps from `restructure` and the story shape are in [plans/rebuild.md](plans/rebuild.md).

## To discuss

| Item | Owner |
|---|---|
| A wiki may read learnings from the public starter repo, and each pack rule names its learning. This conflicts with the `restructure` row "A wiki never fetches from the starter repo", which may narrow to fixes only. | Builder |
| The open questions in `workshop/status.md` on `restructure`. Each returns with its part. | Builder |
| Other harnesses, essentials only: how a harness other than Claude Code turns on the guard and asks the start-up questions (the user's role and name). Today only `.claude/settings.json` does both, and others need `guard.mjs install` by hand. The context-size hook also reads only Claude Code's transcript. | Builder |
| Ingest claim check for answer files: ingest may summarize an answer and drop a claim. A script could check that each confirmed claim lands in a page footnote or open question, with the reviewer judging meaning. Settle it in the ingest part. | Builder |
| Branch switch watch: the hook that asks before a branch change arrived with the pack status warning pull request. Failed if an agent changes the branch without naming it first, or the hook never prompts in a live session. Check the next few sessions, then cut the row or fix the hook. | Builder |

| Model guard watch: not yet seen prompting in a live session, or on an agent started inside a workflow script. Check the next experiments, then cut the row or fix the hook. | Builder |

## Loose ends

| Item | Owner |
|---|---|
| The discuss hook in `working-styles/default/hooks/` turns on only for the word "discuss", not for "discussion mode". Fix it when a user asks. | Builder |

## Next

| Step | Owner |
|---|---|
| The test run gave the `wiki-redaction-agent` the printed rules by hand. A fresh session running the `add` skill end to end is still untested, so whether the skill passes the rules whole is unknown. | Builder |
| Knowledge area owner as a role: gather use cases first. Parked until then. | Builder |
| The pack `PATTERN.md`: add stages, catalogs and evolve, and split rules into `AGENTS.md` and learnings. | Builder |
| Ingest, `check` and their helpers, one small PR at a time, in the order of [rebuild.md](plans/rebuild.md#ingest-in-small-prs). Work through it PR by PR and settle that PR's open items when it starts. Next is the page checks. | Builder |
| Five more checks, each its own PR placed in the same plan: dead paths in the pack `AGENTS.md`, diary-style decision rows (an extension), the Topics line matching the headings in `decisions.md`, bad or repeated rule IDs, and a growing `held/` folder. | Builder |
| The positional-phrase rule: its name, its story from the `nodejs/TSC` rerun cases, and a plain comment on the function. Ships with its PR in the same plan. | Builder |
| `ask`: answers only, and never saves an answer as a page. | Builder |
| Review of past agent sessions on this repo: settle what the review looks at, then run it in four batches by session length. The queue and its results stay in the builder's private notes. | Builder |
| After that review: a product brief for rebuilding the pack from scratch with another LLM, covering the problem, what must always hold, how it runs and the traps. | Builder |
| After the brief: find which instruction text can go because a script already catches the miss or a strong model does it unprompted. | Builder |
| Stories from the phase 5 run notes on `phase-5-tests`. The plan's table "Becomes a learning" lists them. | Builder |

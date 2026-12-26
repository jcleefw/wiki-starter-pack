---
title: Status
status: active
owner: Builder
updated: 2026-12-26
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
| Other harnesses, essentials only: how a harness other than Claude Code turns on the guard and asks the start-up questions (the user's role and name). Today only `.claude/settings.json` does both, and others need `guard.mjs install` by hand. | Builder |
| Ingest claim check for answer files: ingest may summarize an answer and drop a claim. A script could check that each confirmed claim lands in a page footnote or open question, with the reviewer judging meaning. Settle it in the ingest part. | Builder |
| Extension shape, shown on dates: a rules file with an Always section and an Options table, where an option can build on another or rule one out, and `rules.mjs print <topic>` that prints only the options a wiki turned on. The example is on branch `pack-rule-options`: `pack/rules/dates.md`, `pack/rules/redaction.md`, `pack/scripts/rules.mjs`, and the guard check that refuses clashing options. The user reviews it before any decision row. | Builder |

## Loose ends

| Item | Owner |
|---|---|
| The discuss hook in `working-styles/default/hooks/` turns on only for the word "discuss", not for "discussion mode". Fix it when a user asks. | Builder |

## Next

| Step | Owner |
|---|---|
| Rerun the test wiki (`wiki-tests/rule-options`, branch `people-test`) on the current pack: its pages have names swapped for roles and its people file is the old git-ignored `.agents/people.local.md`. Sync the pack, move the file to `people.md` and check that `PEOPLE_CONTACT` (no contacts in people.md) passes, then re-add both cached pages with Haiku. | Builder |
| The test run gave the `wiki-redaction-agent` the printed rules by hand. A fresh session running the `add` skill end to end is still untested, so whether the skill passes the rules whole is unknown. | Builder |
| Watch the Haiku `wiki-redaction-agent` on options: in the people file run it once kept customer device serials, saying `REDACT_CUSTOMER_IDS` (remove customer IDs) was off when the printed rules had it on. The printout now says each listed option is on, and one run after that removed them. Failed if a later run skips a printed option again. | Builder |
| Find out how the blocklist came about: why `.agents/blocklist.local.txt` was added on 2026-12-19 (commits `ec1982c`, `a114803`, `d731eef`) and why it holds no words. Needs a session analysis of that day. Then decide whether the pack's guard needs one too. | Builder |
| Knowledge area owner as a role: gather use cases first. Parked until then. | Builder |
| Decision trim: flag long, overlapping and dead-path rows in `decisions.md`, and the `decision-trim` skill. Not carried over from `restructure`, so nothing warns as the file grows. Watch until it lands. | Builder |
| The pack's status trim, as an option. Waits for the review of the extension shape in To discuss. | Builder |
| The pack `PATTERN.md`: add stages, catalogs and evolve, and split rules into `AGENTS.md` and learnings. Waits for the review of the extension shape in To discuss. | Builder |
| A time zone question at start-up, with a `TIMEZONE` profile answer. `add` uses the machine's zone until then. Needed in the pack too. | Builder |
| `MAP_STALE`: a check that a path named in the pack `AGENTS.md` exists. Arrives with `check`. | Builder |
| The ingest loop with reviewer and footnotes. | Builder |
| `ask`: answers only, and never saves an answer as a page. | Builder |
| Stories from the phase 5 run notes on `phase-5-tests`. The plan's table "Becomes a learning" lists them. | Builder |

---
title: Status
status: active
owner: Builder
updated: 2026-12-23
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
| Extension shape, shown on dates: a rules file with an Always section and an Options table, where an option can build on another or rule one out, and `rules.mjs print <topic>` that prints only the options a wiki turned on. Example uncommitted on this branch: `pack/rules/dates.md`, `pack/rules/redaction.md`, `pack/scripts/rules.mjs`, and the guard's `RULES_OPTIONS`. The user reviews it before any decision row. | Builder |

## Loose ends

| Item | Owner |
|---|---|
| Pull requests #1 (`restructure`) and #2 (`phase-5-tests`) are still open. Closing them is the user's call. | Builder |
| The discuss hook in `working-styles/default/hooks/` turns on only for the word "discuss", not for "discussion mode". Fix it when a user asks. | Builder |

## Next

| Step | Owner |
|---|---|
| Redaction options, queued in order. 1: `KEEP_WORK_EMAILS` (decided): pass 1 keeps an email at the team's work domains, listed in the config, when the option is on. 2: internal links (discussed, not yet approved): a link is internal when an outsider cannot open it without the team's login, and an `internalHosts` list in the config lets pass 1 remove known hosts while the checker reports new ones. 3: `REDACT_CUSTOMER_IDS` (discussed, not yet approved): removes an ID tied to one customer, judged by what it points to, and `WIKI_PUBLIC` builds on it. Roles for `WIKI_PUBLIC` may come from the people file extension. | Builder |
| PR #11 (`pack-rule-options`) has local commits not pushed. Its body still lists the private-wiki redaction question as open: it is decided. Push and update the body when the user says. | Builder |
| The test run gave the checker the printed rules by hand. A fresh session running the `add` skill end to end is still untested, so whether the skill passes the rules whole is unknown. | Builder |
| How a repo extension in `extensions/<name>/` gets turned on. The people file is the first candidate. | Builder |
| Knowledge area owner as a role: gather use cases first. Parked until then. | Builder |
| Decision trim: flag long, overlapping and dead-path rows in `decisions.md`, and the `decision-trim` skill. Not carried over from `restructure`, so nothing warns as the file grows. Watch until it lands. | Builder |
| The pack's status trim, optional. Parked until the extension discussion. | Builder |
| The pack `PATTERN.md`: add stages, catalogs and evolve, and split rules into `AGENTS.md` and learnings. Waits for the extension decision. | Builder |
| A time zone question at start-up, with a `TIMEZONE` profile answer. `add` uses the machine's zone until then. Needed in the pack too. | Builder |
| `MAP_STALE`: a check that a path named in the pack `AGENTS.md` exists. Arrives with `check`. | Builder |
| The ingest loop with reviewer and footnotes. | Builder |
| `ask`: answers only, and never saves an answer as a page. | Builder |
| Stories from the phase 5 run notes on `phase-5-tests`. The plan's table "Becomes a learning" lists them. | Builder |

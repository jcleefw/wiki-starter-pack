---
title: Status
status: active
owner: Builder
updated: 2026-12-20
plans: [workshop/plans/pack-restructure.md]
---

# Status

Open work only. Decisions are in [decisions.md](decisions.md).

The source for the restructure is the local branch `initial-pack`, never pushed. It sits in the folder `../wiki-starter-pack`. This branch, `restructure`, sits in `../wiki-starter-pack-restructure`.

## To discuss

Some rows refer to held decision rows. Those rows stay on `initial-pack` in `.agents/research/held-decisions.md`, because they name the client.

| Item | Owner |
|---|---|
| Design the migration from the seed to the questionnaire setup: the mess signals shown to the human, and how `evolve` runs. | Builder |
| Knowledge area details: owners and user levels per knowledge area, whether a query searches all knowledge areas, retiring a finished epic's knowledge area, and when sources need a separate repo because git cannot hide a folder. | Builder |
| Build the synthetic client project's test data, and pick the open-source project. | Builder |
| The pack should offer several ingestion strategies. The guide plus allow-list approach is one of them. Review the held row that assumes it: `ingest.mjs start --rewrite` ("a vendor's pages"). | Builder |
| Name for a catalog entry: "fix", "extension" or another word. It is a change to the wiki's setup plus its decision, born in a knowledge area and moved up when shared. | Builder |
| What the starter repo's root `catalog/` folder is for, now that a wiki never fetches from it: a menu of ready-made extensions a new wiki copies in once, or nothing. | Builder |
| The Knowledge areas row on rules only one knowledge area needs conflicts with knowledge area catalogs. Decide which changes for one knowledge area are decision rows and which are catalog entries. | Builder |
| Binary sources (PDF, Word, images): whether a converter ships, and where the original goes. The redaction patterns cannot read binary files. | Builder |
| Design standing context in place of the people guide: background that every ingest reuses, such as who makes calls, which source wins, and which terms carry more weight. The project fills in the kind. | Builder |
| Does a gaps list ship? It holds what is not yet decided, and trimming it by hand cost too much time. Open: how to keep it useful without that trim. | Builder |
| Does `.agents/portability.md` ship? Its Pi section is gone. The held row "Harness support one level at a time" waits on it. | Builder |
| Does `.agents/plans/rejected.md` ship? `asked-check.mjs` searches it, and the file does not exist yet. The held rejected options move there if it ships. | Builder |
| `project/overrides.md` and `project/decisions.md` both hold a project's own rules. Is one of them redundant? | Builder |
| A tutorial that triggers for a first-time user. | Builder |
| Move the session-analysis skill into the starter pack. | Builder |
| Graduation: keep a knowledge area's `decisions.md` short by moving rows up into `rules/` or a catalog. Settle where an archive of all decisions lives (evolve may fix in place or start again), where a row goes when the wiki has one knowledge area, and who approves. Evolve stays a human request. | Builder |
| Fallback if the Topics line misses rows: a search script, `decisions.mjs find <words>`, that prints each matching row with its topic, read from the `## ` headings. | Builder |
| Feature flags for default extensions, such as each kind of check and restriction (the reader block, the stale-path check, the keyword hook): which can be turned off, where the flag lives, and how it fits the governing, default and optional extension levels. | Builder |

## Next: restructure, resume here

The plan is [pack-restructure.md](plans/pack-restructure.md).

| Step | Owner |
|---|---|
| Phase 3, step 1: build the seed from `PATTERN.md` and the seed file tree in the plan. `lib.mjs`, `wiki.config.json`, `add.mjs` (any text file, `--replace`, `--name`), `check.mjs`, `.gitignore`, `rules/redaction.md`, the redaction-checker agent, the add skill and `profile.mjs` (add takes its time zone) `ingest.mjs` (start, verdict, finish, stop), `guard.mjs` with `.githooks/pre-commit`, and `.claude/settings.json` (guard hint at session start, profile questions on each prompt) are in. The ingest, ask and check skills, their agents, `rules/writing-rules.md` and the page templates are in. The pack's `AGENTS.md` and `CLAUDE.md`, the stale-path check on `AGENTS.md`, the guard block on reader commits and `scripts/keywords.mjs` are in. Next: step 2, the generator. On the first test-project ingest, watch whether `sonnet` is enough for the reviewer, the gate most likely to need a stronger model. The generator must copy the `.claude/` symlinks as links, and create each knowledge area's `sources/` and `pages/` folders with a `.gitkeep`, or the stale-path check on `AGENTS.md` fires on a fresh knowledge area. | Agent |
| After the ask skill is written, before `pack/README.md`: discuss the gaps list (the To discuss row), using the questions the wiki could not answer. | Builder |
| Step 2 also: the pack's `AGENTS.md` rule on a knowledge area's `decisions.md` says to read the Topics line, then the topic you work in, and to file a new row the same way. `check.mjs` warns at the row count in `wiki.config.json` (100 by default) refuses a Topics line that disagrees with the headings, and refuses a row dated later than the row above it. The seed's `decisions.md` starts with an empty Topics line. | Agent |
| Give each rule an ID, add the machine violation log, and extend `diary-check`, which now reads status and plans, to decision rows. Length stays a warning. | Agent |

## Watch

| Item | Owner |
|---|---|
| Whether the default row limit for the `decisions.md` warning (set in `wiki.config.json`) is right. Check it against the workshop's own `decisions.md` until the pack is finished. | Builder |

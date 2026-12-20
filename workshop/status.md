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
| Design evolve: which signs show a blurry area, and how its suggestions and direction questions are put to the user. Then fix `pack/PATTERN.md` line 35 to match. | Builder |
| Knowledge area details: owners and user levels per knowledge area, whether a query searches all knowledge areas, retiring a finished epic's knowledge area, and when sources need a separate repo because git cannot hide a folder. | Builder |
| Build the synthetic client project's test data, and pick the open-source project. | Builder |
| The pack should offer several ingestion strategies. The guide plus allow-list approach is one of them. Review the held row that assumes it: `ingest.mjs start --rewrite` ("a vendor's pages"). | Builder |
| Name for a catalog entry: "fix", "extension" or another word. It is a change to the wiki's setup plus its decision, born in a knowledge area and moved up when shared. | Builder |
| What the starter repo's root `catalog/` folder is for, now that a wiki never fetches from it: a menu of ready-made extensions a new wiki copies in once, or nothing. | Builder |
| The Knowledge areas row on rules only one knowledge area needs conflicts with knowledge area catalogs. Decide which changes for one knowledge area are decision rows and which are catalog entries. | Builder |
| Fetching: a generic fetch step that names no tool, so `add` can take a link (web fetch, a connected tool, else ask the user to export or paste), with tool-specific fetchers such as Notion as default extensions. Part of `add` or a separate `fetch` skill. Also fix `pack/PATTERN.md` line 60 ("seed", "catalog fix"). | Builder |
| Binary sources (PDF, Word, images): whether a converter ships, and where the original goes. The redaction patterns cannot read binary files. | Builder |
| Design standing context in place of the people guide: background that every ingest reuses, such as who makes calls, which source wins, and which terms carry more weight. The project fills in the kind. | Builder |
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
| Phase 3, step 3: write `pack/README.md`. Step 2 is in: `scripts/start-new-wiki.mjs` copies the files git tracks in `pack/`, adds the first knowledge area and `installed.md`, commits on main, then turns on the guard. `check.mjs` checks each knowledge area's `decisions.md`. On the first test-project ingest, watch whether `sonnet` is enough for the reviewer, the gate most likely to need a stronger model. | Agent |
| The guard refuses a staged path or file that holds the `USER_NAME` from `.agents/profile.local.env`, with a test. Ask the user first. | Agent |
| Check whether the pack's and the workshop's `AGENTS.md` tell a person how to set up their personal settings in the profile. | Agent |
| `check.mjs` warns when a knowledge area's git-ignored `held/` reaches `sources.heldWarnAt` in `wiki.config.json` (5 to start, watch it on the test project), telling the person to go through `HELD.md` or ask for help. A warning, never a block. | Agent |
| Give each rule an ID, add the machine violation log, and extend `diary-check`, which now reads status and plans, to decision rows. Length stays a warning. | Agent |

## Watch

| Item | Owner |
|---|---|
| On the first test-project runs, whether the same "Not in the wiki" question from `/ask` comes back. If it does, design a gaps list from those cases. | Builder |
| Whether the defaults for the `decisions.md` warnings in `wiki.config.json`, `rowLimit` and `trimAfter`, are right. Check it against the workshop's own `decisions.md` until the pack is finished. | Builder |

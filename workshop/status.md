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
| The pack should offer several ingestion strategies. The guide plus allow-list approach is one of them. Review the held row that assumes it: `ingest.mjs start --rewrite` ("a vendor's pages"). | Builder |
| Name for a catalog entry: "fix", "extension" or another word. It is a change to the wiki's setup plus its decision, born in a knowledge area and moved up when shared. | Builder |
| Versioning for the pack: how a wiki records the pack version it started from, and what that version lets it do later. | Builder |
| The Knowledge areas row on rules only one knowledge area needs conflicts with knowledge area catalogs. Decide which changes for one knowledge area are decision rows and which are catalog entries. | Builder |
| Fetching: a generic fetch step that names no tool, so `add` can take a link (web fetch, a connected tool, else ask the user to export or paste), with tool-specific fetchers such as Notion as default extensions. Part of `add` or a separate `fetch` skill. Also fix `pack/PATTERN.md` line 60 ("seed", "catalog fix"). | Builder |
| Binary sources (PDF, Word, images): whether a converter ships, and where the original goes. The redaction patterns cannot read binary files. | Builder |
| Design standing context in place of the people guide: background that every ingest reuses, such as who makes calls, which source wins, and which terms carry more weight. The project fills in the kind. Evidence for a people part: in the nodejs/TSC rerun the writer gave a handle's words to the wrong person and guessed pronouns, which a who's-who would prevent. | Builder |
| Does `.agents/portability.md` ship? Its Pi section is gone. The held row "Harness support one level at a time" waits on it. | Builder |
| Does `.agents/plans/rejected.md` ship? `asked-check.mjs` searches it, and the file does not exist yet. The held rejected options move there if it ships. | Builder |
| A tutorial that triggers for a first-time user. | Builder |
| Graduation: keep a knowledge area's `decisions.md` short by moving rows up into `rules/` or a catalog. Settle where an archive of all decisions lives (evolve may fix in place or start again), where a row goes when the wiki has one knowledge area, and who approves. Evolve stays a human request. | Builder |
| Fallback if the Topics line misses rows: a search script, `decisions.mjs find <words>`, that prints each matching row with its topic, read from the `## ` headings. | Builder |
| Feature flags for default extensions, such as each kind of check and restriction (the reader block, the stale-path check, the keyword hook): which can be turned off, where the flag lives, and how it fits the governing, default and optional extension levels. Include the working style: the default ships with the pack, and a team tweaks it in its own wiki. Is it locked or open, and where does a team's version live, as a proper path in the wiki rather than a personal profile? Also flags for the people background (who's who, roles, pronouns) as a default extension, ingest follow-ups at the block limit (off by default), the pack's diary-row refusal, rule IDs, violation log and how its count table is shown, and the reply style. | Builder |

## Next: restructure, resume here

The plan is [pack-restructure.md](plans/pack-restructure.md).

| Step | Owner |
|---|---|
| Review the open pull request and check the first run of the rule-breaks Action ([rule-breaks.yml](../.github/workflows/rule-breaks.yml)). Only the user merges it. | Builder |
| On branch `phase-5-tests`: read the Gaps tables in the run notes of [tests/synthetic-client/runs/](../tests/synthetic-client/runs/) and [tests/nodejs-tsc/runs/](../tests/nodejs-tsc/runs/), and pick which to fix first. | Builder |
| Finish the nodejs/TSC rerun in `../wiki-tests/nodejs-tsc-2`, which holds the lock: group 2 stopped at three blocks, group 3 passed review, and group 4 stopped at three blocks. Write group 4 into the run notes. Decide whether the three-block limit holds. Then pick fixes from the Gaps table of the [rerun notes](../tests/nodejs-tsc/runs/2026-12-20-rerun.md), and settle `ingest.groupSize`. | Builder |
| Build [ingest follow-ups at the block limit](plans/ingest-follow-ups.md). Then finish the nodejs/TSC rerun with it: group 4 stopped on a sentence that invents the outcome of a release proposal, and older pages still use "they" for a person. Add the writer self-check line on outcomes no source states. | Builder |
| Commit the hand-copied `scripts/add.mjs` in `../wiki-tests/synthetic-client`, or leave it until pack versioning. | Builder |

## Watch

| Item | Owner |
|---|---|
| Trial of the dyslexia-friendly reply style. Then decide whether it is the default working style's, or only one user's own working style. | Builder |
| On the first test-project ingest, whether `sonnet` is enough for the reviewer, the gate most likely to need a stronger model. | Builder |
| Whether a teammate can follow `pack/README.md` alone to set up, add, ingest and ask. Test it on the first test project. | Builder |
| On the first test-project runs, whether the same "Not in the wiki" question from `/ask` comes back. If it does, design a gaps list from those cases. | Builder |
| Whether the defaults for the `decisions.md` warnings in `wiki.config.json`, `rowLimit` and `trimAfter`, are right. Check it against the workshop's own `decisions.md` until the pack is finished. | Builder |

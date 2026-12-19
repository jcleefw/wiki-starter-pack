---
title: Status
status: active
owner: Builder
updated: 2026-12-19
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
| Scope details: owners and user levels per scope, whether a query searches all scopes, retiring a finished epic's scope, and when sources need a separate repo because git cannot hide a folder. | Builder |
| Build the synthetic client project's test data, and pick the open-source project. | Builder |
| The pack should offer several ingestion strategies. The guide plus allow-list approach is one of them. Review the held row that assumes it: `ingest.mjs start --rewrite` ("a vendor's pages"). | Builder |
| Design standing context in place of the people guide: background that every ingest reuses, such as who makes calls, which source wins, and which terms carry more weight. The project fills in the kind. | Builder |
| Does a gaps list ship? It holds what is not yet decided, and trimming it by hand cost too much time. Open: how to keep it useful without that trim. | Builder |
| Does `.agents/portability.md` ship? Its Pi section is gone. The held row "Harness support one level at a time" waits on it. | Builder |
| Does `.agents/plans/rejected.md` ship? `asked-check.mjs` searches it, and the file does not exist yet. The held rejected options move there if it ships. | Builder |
| `project/overrides.md` and `project/decisions.md` both hold a project's own rules. Is one of them redundant? | Builder |

## Next: restructure, resume here

The plan is [pack-restructure.md](plans/pack-restructure.md).

| Step | Owner |
|---|---|
| Run `/decision-trim` on `workshop/decisions.md`: the guard warns that enough decisions were added to need a trim. | Agent |
| Phase 2, step 3: read the rows of `wiki/content-decisions.md` and the held rows on `initial-pack`, and propose generic rewrites of the rows whose idea is generic. | Agent |
| Propose a check that warns when a pack file uses a benchmark-shaped word, such as vendor or Notion. | Agent |
| Give each rule an ID, add the machine violation log, and extend `diary-check` to status and decision files. Length stays a warning. | Agent |

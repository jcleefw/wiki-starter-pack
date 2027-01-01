# Decisions

Decisions about how the starter pack is built and how this workshop works. A record, grouped by topic, newest first within each topic. The workshop rules are in [AGENTS.md](../AGENTS.md) and the working style in [working-styles/default/AGENTS.md](../working-styles/default/AGENTS.md): a row never repeats one. Open work is in [status.md](status.md). A row states the decision and links to its story in [learnings/](../learnings/README.md), which holds the reason. A row with no story keeps its `Reason:` clause until the story is written.

Rows from the earlier `restructure` branch return with the part they belong to.

Topics: [Direction](#direction), [Learnings](#learnings), [Checks](#checks)
Read a topic's table before work in that topic.

## Direction

| Date | Decision |
|---|---|
| 2027-01-01 | Workshop level: agents and headless runs default to a cheap model. Rejected: forcing one model on every agent, which overrides the redaction agent's `haiku`. Story: [right-model-for-the-task](../learnings/right-model-for-the-task.md). |
| 2027-01-01 | Pack level: a new knowledge area starts with no fixed page kinds, and its first ingest writes them. Reason: a team cannot pick folders before it has a page. |
| 2027-01-01 | Pack level: a wiki has one page style, set once in `wiki.config.json`, and starts on `default` (the Karpathy layers). A team may switch: change the key and re-run ingest over the same sources. Reason: a team cannot pick a style before it has a page. Story: [choices-live-in-the-config](../learnings/choices-live-in-the-config.md). |
| 2027-01-01 | Pack level: `index.md` and `log.md` come with the first ingest of a knowledge area. The pack ships a trimmed `PATTERN.md` that describes the whole model with no status markers, and the README says what works today. It leaves out answers saved as pages, the owner role, stages, catalogs and evolve. `subjectKind` stays in the config. Reason: a new wiki needs one picture of how it works. |
| 2027-01-01 | Pack level: a wiki holds several knowledge areas, and the generator makes exactly one on day one. The part is a knowledge area, in full. Stories: [settled-taxonomy](../learnings/settled-taxonomy.md), [several-knowledge-areas](../learnings/several-knowledge-areas.md). |
| 2027-01-01 | Pack level: the `wiki-redaction-agent` stays on the cheaper `haiku` model on purpose. Reason: redaction is cheap work. |
| 2027-01-01 | Pack level: every wiki ships a `status.md`, and the pack has no `status-trim` skill. Reason: how a builder judges and cuts rows may differ from the workshop's. |
| 2027-01-01 | Pack level: a format a script can match is removed by pass 1, not left to the agent's judgement. Rejected: removing any long number in a source, which would take dates and readings. |
| 2027-01-01 | Pack level: pass 1 keeps role mailboxes such as `support@` at any domain. Rejected: a `redaction.publicContacts` list that the user confirms address by address, a question per add for a rare case. |
| 2027-01-01 | Pack level: names stay in a public wiki too, since a reader needs to know who said or decided what. Redaction removes only contact details. Rejected: a public wiki swapping names for roles. |
| 2027-01-01 | Workshop level: the private source cache is inside the repo, in the git-ignored `.agents/cache/`. Reason: refetching costs time and tokens. Rejected: a cache outside the repo. |
| 2027-01-01 | Pack level: the Remove rules run in every wiki, private ones too. Rejected: lighter redaction for a private wiki. |
| 2027-01-01 | Committed files call the client test bed "the benchmark wiki", never by the client's name. Reason: the repo is public. |
| 2026-12-31 | Pack level: the shipped timestamp format is a date only, `YYYY-MM-DD`, and a team may set a longer one. Every page starts with front matter that holds `title`, `summary`, `created` and `updated`. Reason: an ingest agent cannot know the time of day. Story: [front-matter-read-first](../learnings/front-matter-read-first.md). |
| 2026-12-29 | Pack level: the diary checks (`DIARY_SAID`, `DIARY_DATES`) are an optional extension in `pack/extensions/diary-check/`, off by default. Reason: a team may not want that style enforced. |
| 2026-12-29 | Pack level: a page never names a meeting, or any source, by its position, such as "a later meeting". Its check ships with ingest and stays on meetings, sessions, calls and weeks until a run shows another noun. Reason: an LLM writes it as narration, and a page is read in any order. |
| 2026-12-28 | Workshop level: a rule line in `AGENTS.md` holds the full instruction, its tag and its Story link. The reason, the cases and the commands live in the story. Reason: an agent follows what it loads and rarely follows a link, so the instruction stays loaded, and the story is already the record. Rejected: keeping a command such as `git switch -c` in the rule line. |
| 2026-12-27 | Pack level: the roles are reader, maintainer and builder, and each changes the wiki by pull request. A reader commits nothing. A maintainer adds sources and runs ingests: it changes sources, pages (only in an ingest), its own knowledge area's `decisions.md` and rows in `status.md`, and adds a status row for a follow-up, for itself, the knowledge area owner or a builder. A builder changes everything else: shared rules, templates, scripts, skills, agents, hooks and config. The knowledge area owner role is parked until use cases are gathered. Story: [private-profile](../learnings/private-profile.md). |
| 2026-12-23 | Pack level: a kept answer is a source with `kind: answer`, `question` and `confirmed-by`, brought in by `add`. Ingest cites the original source for a fact the answer footnoted, the answer file marked `(answer)` for a confirmed new claim, and makes an unconfirmed one an open question. Reason: citing the answer for all would let the wiki cite itself. |
| 2026-12-22 | Pack level: `ask` answers and never saves an answer as a page, so the pack has no `answers/` folder or saved-answer template. An answer worth keeping comes in as a source through `add`. Reason: a page holds only what a source states, and a saved answer has no source. |
| 2026-12-22 | Pack level: the role rule for a maintainer is a rule in the pack's `AGENTS.md`, which the agent follows while the wiki is used. No script enforces it. Reason: the rule depends on how a team uses its wiki, so it is settled in use and not built ahead. |
| 2026-12-22 | Pack level: the pack's `AGENTS.md` is a short map: paths, roles, the setup-change rule, the correction loop and the commit rules. Detail goes in a file it points to. Story: [pack-agents-short-map](../learnings/pack-agents-short-map.md). |
| 2026-12-22 | Pack level: the pack ships the correction loop as a default a team can turn off. Its record step depends on the role: a builder records anywhere, a maintainer only in its knowledge area's `decisions.md` after asking, and a reader nowhere that is committed. Story: [name-the-level](../learnings/name-the-level.md). |
| 2026-12-22 | Pack level: an agent never asks a user who is not a builder about a setup change, and writes none. It says a builder must make it. Setup is every file only a builder may change. Story: [private-profile](../learnings/private-profile.md). |
| 2026-12-22 | Pack level: the pack ships no keywords. `discuss` and `proof` stay in `working-styles/default/`, and their hook returns there as a personal option. Story: [default-checks-stay-apart](../learnings/default-checks-stay-apart.md). |
| 2026-12-22 | Rejected: plugin install machinery, with versioned installs and override files. Reason: it costs a lot to build before there are users, and an agent can tailor a rule from its story. |
| 2026-12-22 | The working style holds how agents talk and work. No outside memory, the correction loop and check before you claim are repo rules in the workshop `AGENTS.md`. Closed stays closed, no checkpoint gate, yes means the suggestion and the compaction handoff stay in the style. |
| 2026-12-21 | The pack's goal: a starting point for a team's client-project wiki where every fact is traceable to its source and safe to share. A part stays in the pack only if it serves the team, the source trail or safety. Reason: phase 5 built rules from one source kind into the pack. |

## Learnings

| Date | Decision |
|---|---|
| 2026-12-28 | Workshop level: a decision row is one plain sentence plus a link to its story, which tells why the row exists so a reader with no background can follow. A row with no story keeps its `Reason:` clause until the story exists. Story: [decision-row-format](../learnings/decision-row-format.md). |
| 2026-12-21 | Learnings live in the starter repo's root `learnings/`, not in the pack. Reason: a wiki uses only a few of them, and shipping all of them fills the pack with unwanted documents. |

## Checks

| Date | Decision |
|---|---|
| 2027-01-01 | Workshop level: the session-start hook loads only `status.md` and the Topics line. Left out from the `restructure` version: the profile, the rules copy and the question template. |
| 2027-01-01 | Rejected: a hook that refuses a decision reply when no file was read in that turn. Reason: replayed on past sessions, it caught 5 of 11 known cases and would have interrupted 222 of 579 replies, because most misses came from reading too little or the wrong file. |
| 2027-01-01 | Workshop level: the decisions trim script runs by hand, never in the guard. Reason: the long rows already in `decisions.md` would warn every time. |
| 2026-12-22 | Workshop level: the generator starts a new wiki from the sample in `pack/`, a ready example with the day-one files. It copies only the saved version of the sample, so no private file reaches a team's wiki. It needs a new or empty folder. Story: [generator-starts-from-the-sample](../learnings/generator-starts-from-the-sample.md). |
| 2026-12-22 | Workshop level: one GitHub Action runs the story check on pull requests, and nothing else. It is not in the pack. Reason: the local hook can be skipped, and the story check needs no private file. |

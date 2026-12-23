# Decisions

Decisions about how the starter pack is built and how this workshop works. A record, grouped by topic, newest first within each topic. The workshop rules are in [AGENTS.md](../AGENTS.md) and the working style in [working-styles/default/AGENTS.md](../working-styles/default/AGENTS.md): a row never repeats one. Open work is in [status.md](status.md). A row states the decision and links to its story in [learnings/](../learnings/README.md), which holds the reason. A row with no story keeps its `Reason:` clause until the story is written.

Rows from the earlier `restructure` branch return with the part they belong to.

Topics: [Direction](#direction), [Learnings](#learnings), [Checks](#checks)
Read a topic's table before work in that topic.

## Direction

| Date | Decision |
|---|---|
| 2026-12-22 | Pack level: every knowledge area starts with an empty `sources/` and `pages/{subjects,concepts,how-to}/`, each kept by a `.gitkeep`. `index.md` and `log.md` come with the first ingest. The pack ships a trimmed `PATTERN.md` that describes the whole model with no status markers, and the README says what works today. It leaves out saved answers, the owner role, stages, catalogs and evolve. `subjectKind` stays in the config. Reason: ingest and `add` write into folders that already exist, and a new wiki needs one picture of how it works. |
| 2026-12-22 | Pack level: `ask` answers and never saves an answer as a page, so the pack has no `answers/` folder or saved-answer template. An answer worth keeping comes in as a source through `add`. Reason: a page holds only what a source states, and a saved answer has no source. |
| 2026-12-22 | Pack level: the role rule for a maintainer is a rule in the pack's `AGENTS.md`, which the agent follows while the wiki is used. No script enforces it. Reason: the rule depends on how a team uses its wiki, so it is settled in use and not built ahead. |
| 2026-12-22 | Pack level: a maintainer changes sources, pages (only in an ingest), its own knowledge area's `decisions.md`, and rows in `status.md`. A maintainer adds a status row for a follow-up, for itself, the knowledge area owner or a builder. A builder changes everything else: shared rules, templates, scripts, skills, agents, hooks and config. Story: [private-profile](../learnings/private-profile.md). |
| 2026-12-22 | Pack level: every wiki ships a `status.md`, and it is not optional. Its trim is optional, and it is parked until the extension discussion, so the pack builds none yet. Reason: how a builder trims a wiki's status may differ from the workshop's, so building it now is premature. |
| 2026-12-22 | Pack level: the pack's `AGENTS.md` is a short map: paths, roles, the setup-change rule, the correction loop and the commit rules. Detail goes in a file it points to. Story: [pack-agents-short-map](../learnings/pack-agents-short-map.md). |
| 2026-12-22 | Pack level: a wiki holds several knowledge areas, each a folder `knowledge-areas/<name>/` with its own `knowledge-area.json` and `decisions.md`. The generator makes exactly one on day one, with an example topic and row in its `decisions.md` and an example `AGENTS.md` and `CLAUDE.md` that a team deletes. A knowledge area's own `AGENTS.md` is optional: later areas get none, and a team adds one when its agents need rules of their own. The knowledge area owner role is parked until use cases are gathered, and the owner stays a name in `knowledge-area.json`. The part is a knowledge area, in full. A user may say "area" when it is obvious, and the agent asks when it is unclear. Story: [settled-taxonomy](../learnings/settled-taxonomy.md). Reason for several: going from several to one costs nothing, and going from one to several moves every path. |
| 2026-12-22 | Pack level: the pack ships the correction loop as a default a team can turn off. Its record step depends on the role: a builder records anywhere, a maintainer only in its knowledge area's `decisions.md` after asking, and a reader nowhere that is committed. Story: [name-the-level](../learnings/name-the-level.md). |
| 2026-12-22 | Pack level: an agent never asks a user who is not a builder about a setup change, and writes none. It says a builder must make it. Setup is every file only a builder may change. Story: [private-profile](../learnings/private-profile.md). |
| 2026-12-22 | Pack level: the people file, which resolves a name to a role, is an extension and ships off. A wiki without it names people by role or says "the user". Reason: not every wiki needs one, and a default file would hold names the team has not chosen to record. |
| 2026-12-22 | Pack level: the roles are reader, maintainer and builder. A reader commits nothing, a maintainer adds sources and runs ingests, and a builder changes rules, scripts, skills and agents, all by pull request. The knowledge area owner role is parked until use cases are gathered. Story: [private-profile](../learnings/private-profile.md). |
| 2026-12-22 | Pack level: the pack ships no keywords. `discuss` and `proof` stay in `working-styles/default/`, and their hook returns there as a personal option. Story: [default-checks-stay-apart](../learnings/default-checks-stay-apart.md). |
| 2026-12-22 | Rejected: plugin install machinery, with versioned installs and override files. Reason: it costs a lot to build before there are users, and an agent can tailor a rule from its story. |
| 2026-12-22 | Rejected: a concept doc alone, like Karpathy's LLM wiki write-up, in place of a template. Reason: prose sets pages up wrongly, and the failures phase 5 found are not in the concept. |
| 2026-12-22 | The working style holds how agents talk and work. No outside memory, the correction loop and check before you claim are repo rules in the workshop `AGENTS.md`. Closed stays closed, no checkpoint gate, yes means the suggestion and the compaction handoff stay in the style. |
| 2026-12-21 | The pack's goal: a starting point for a team's client-project wiki where every fact is traceable to its source and safe to share. A part stays in the pack only if it serves the team, the source trail or safety. Reason: phase 5 built rules from one source kind into the pack. |
| 2026-12-21 | `main` is rebuilt one part per small pull request. `initial-pack` stays local and is never pushed. `restructure` and `phase-5-tests` are parts bins. Reason: one large PR was hard to trace, and `initial-pack`'s history holds client content. |
| 2026-12-19 | Committed files never name a client. The client test bed is "the benchmark wiki". The pre-commit guard blocks any word from the private, git-ignored `.agents/blocklist.local.txt`. Reason: the repo is public. |
| 2026-12-19 | The repo root is the workshop for building the pack. Only `working-styles/default/` is committed. A user's own working style in `working-styles/<user>/` is git-ignored, and no committed folder or file is named for a person. Reason: the repo is public. |

## Learnings

| Date | Decision |
|---|---|
| 2026-12-22 | Workshop level: a story is written for a reader who has never opened this repo. It states the lesson in general words, defines each repo term on first use, and gives cases a stranger can picture. Reason: stories written for people who already work in the repo lost their readers, and a rule's reason is what the story is for. |
| 2026-12-22 | Workshop level: every decision is checked for a story. An existing story on the same topic is grown before a new one is written, and a new one is written only when none fits. Reason: a story per decision scatters one idea across many files. |
| 2026-12-22 | Workshop level: a rule has a story only when its reason is not clear from the rule. A story may have no rule yet, and its front matter says `rule: none` until the learning becomes a rule. Reason: a story that repeats its rule adds nothing, and some learnings are not yet decided. |
| 2026-12-22 | Workshop level: `scripts/story-check.mjs` checks each story's front matter, that its rule exists, and that the rule, the story and the index link to each other. The guard runs it when a story or an `AGENTS.md` is staged. A rule with no story is skipped. A script cannot tell whether a summary says what its rule says, so an agent compares the two. Reason: a rule and its story drift. |
| 2026-12-22 | Each `AGENTS.md` rule keeps its full instruction and, when it has a story, links to it in `learnings/`. The reason moves to the story, which opens with a short summary. Reason: an agent follows what it loads and rarely follows a link, so the instruction stays loaded. |
| 2026-12-22 | Workshop level: a decision row is one plain sentence plus a link to its story. A row with no story keeps its `Reason:` clause until the story exists. Reason: the reason was written twice, in the row and in the story. |
| 2026-12-22 | Workshop level: each story opens with front matter: `title`, `topic`, `stage`, `tags`, `rule` and a one-line `summary`. The body keeps its full summary paragraph. Reason: an agent picks a story from it and spends fewer tokens. A script reads `summary` for the rule check. |
| 2026-12-22 | Workshop level: `learnings/README.md` indexes every story, grouped by the `stage` in its front matter: `watching`, `watchout` or `decided`. A decision row links to its story, and `decisions.md` indexes none. Reason: some learnings never become a decision. |
| 2026-12-22 | Every decision row has a story: why the row exists, told so a reader with no background can follow it. A story names nothing that goes stale, such as a branch or a date used as a pointer. Story: [no-stale-references](../learnings/no-stale-references.md). |
| 2026-12-21 | Learnings live in the starter repo's root `learnings/`, not in the pack. Reason: a wiki uses only a few of them, and shipping all of them fills the pack with unwanted documents. |

## Checks

| Date | Decision |
|---|---|
| 2026-12-22 | Workshop level: the generator starts a new wiki from the sample in `pack/`, a ready example with the day-one files. It copies only the saved version of the sample, so no private file reaches a team's wiki. It needs a new or empty folder. Story: [generator-starts-from-the-sample](../learnings/generator-starts-from-the-sample.md). |
| 2026-12-22 | Workshop level: one GitHub Action runs the story check on pull requests, and nothing else. It is not in the pack. Reason: the local hook can be skipped, and the story check needs no private file. |
| 2026-12-22 | Workshop level: the `status.md` trim script and skill stay in `workshop/`, next to the file they trim, and not in a working style or root `scripts/`. Reason: the trim is optional, and root `scripts/` holds only what runs by default. |
| 2026-12-22 | Workshop level: changes stay off `main` until reviewed, and a script checks it whether or not the host protects `main`. Story: [no-commits-on-main](../learnings/no-commits-on-main.md). |
| 2026-12-22 | Root `scripts/` holds only what runs by default. An optional part lives by owner: personal in `working-styles/<user>/`, turned on in that user's git-ignored settings, or repo-wide in `extensions/<name>/` with its tests. Story: [default-checks-stay-apart](../learnings/default-checks-stay-apart.md). |
| 2026-12-22 | The profile asks `USER_TYPE` (the user's role) and `USER_NAME`, and the prompt hook asks each while it is missing. Each later part adds the key it needs. Story: [role-not-title](../learnings/role-not-title.md). |
| 2026-12-21 | The prompt hook `profile-check.mjs` turns on the guard in a clone where it is off, by setting `core.hooksPath`. Reason: Git never runs a repo's committed hooks by itself, and nobody remembers `guard.mjs install`. |
| 2026-12-20 | The workshop guard refuses a staged file whose path or text holds the profile's `USER_NAME`, like a blocklist word. Story: [private-profile](../learnings/private-profile.md). |
| 2026-12-19 | A behaviour that keeps going wrong becomes a check that refuses. A check the agent reports on itself becomes one a script runs, and key checks also run in the git pre-commit hook. |

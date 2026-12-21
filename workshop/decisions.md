# Decisions

Decisions about how the starter pack is built and how this workshop works. A record, grouped by topic, newest first within each topic. The workshop rules are in [AGENTS.md](../AGENTS.md) and the working style in [working-styles/default/AGENTS.md](../working-styles/default/AGENTS.md): a row never repeats one. Open work is in [status.md](status.md).

Topics: [Direction and test beds](#direction-and-test-beds), [Wiki setup](#wiki-setup), [Knowledge areas](#knowledge-areas), [Adding sources](#adding-sources), [Ingest and pages](#ingest-and-pages), [Agents and keywords](#agents-and-keywords), [Catalogs and evolve](#catalogs-and-evolve), [Checks](#checks)

## Direction and test beds

| Date | Decision |
|---|---|
| 2026-12-20 | Run notes committed in `tests/` link with paths relative to the file. Chat reports keep full absolute paths. Reason: an absolute path holds the user's name, and the guard blocks it in this public repo. |
| 2026-12-20 | The open-source project is `nodejs/TSC`, run locally in the sibling folder `../wiki-tests/`, never a temp folder. `tests/` keeps its run notes and paths, never its text. Reason: its minutes drift like a client's, and it has no license. |
| 2026-12-19 | Committed files never name a client. The client test bed is "the benchmark wiki". The pre-commit guard blocks any word from the private, Git-ignored `.agents/blocklist.local.txt`. Reason: the repo is public. |
| 2026-12-19 | The public repo is rebuilt on a new `main` from `fce2abb`, with parts added one at a time. `initial-pack` stays local and is never pushed. Reason: its history holds client content. |
| 2026-12-19 | The repo root is the workshop for building the pack. Only `working-styles/default/` is committed. A user's own working style in `working-styles/<user>/` is git-ignored, and no committed folder or file is named for a person. Reason: the repo is public. |
| 2026-12-19 | Two test projects besides the benchmark wiki: a synthetic client project as committed test data, and an open-source project as the messy real-world run. Reason: the first checks each part against known truth, the second checks the mess signals. |
| 2026-12-19 | The benchmark wiki is the test bed: a real client wiki, run locally only. Its history shows a wiki that started small and matured. Reason: it proves the migration path, and its data is client data. |

## Wiki setup

| Date | Decision |
|---|---|
| 2026-12-20 | The generator copies only the files git tracks in `pack/`, keeps symlinks as links, and makes the first commit on main before it turns on the guard. Reason: no local or private file reaches a new wiki, and the guard refuses commits on main. |
| 2026-12-19 | A project starts by cloning the starter-pack repo and running the generator script, which copies `pack/` into a new repo. Rejected for now: a GitHub template repo (two repos to keep in step). An agent bootstrap skill may come later and reuse the script. |
| 2026-12-19 | `pack/` is copied as the root of each new wiki. `catalog/` and `working-styles/` sit beside it in the workshop. Per-user settings (time zone, role, name) ship in the pack, and each person's answers stay in a local, Git-ignored file. |
| 2026-12-19 | Timestamps use one format across sources, pages and logs, set in `wiki.config.json`. The pack ships `YYYY-MM-DD HH:mm` as the default, and scripts never hard-code a format. Reason: the user dictates how times are written. |
| 2026-12-19 | The roles are Reader, Maintainer, Builder and Knowledge area owner. |

## Knowledge areas

| Date | Decision |
|---|---|
| 2026-12-20 | `scripts/knowledge-area.mjs new <name>` adds a knowledge area, and the generator uses the same writer. Adding one by hand also works: the guard allows a `.gitkeep` under `pages/` outside an ingest. Reason: one command misses no piece. |
| 2026-12-20 | The pack calls a team's, epic's or whole wiki's folder a "knowledge area", in full in prose, folders, files and flags. An agent reads "area" as the same thing when it is obvious, and asks when it is not. Rejected: "scope" (clashes with "scope of work" in sources) and "wing". |
| 2026-12-20 | A knowledge area's `decisions.md` starts with a Topics line. An agent reads that line, then only the topic it works in, and files a new row the same way. When no topic fits, it suggests a new topic to the user. Reason: reading the whole file costs context every session. |
| 2026-12-19 | A wiki is built from knowledge areas: a team, an epic, or the whole wiki. Each knowledge area has its own sources, guides, pages, decisions and owners, and shared knowledge sits above them. |
| 2026-12-19 | Knowledge area folders stay flat and name their parent in `knowledge-area.json`. Reason: an epic can move to another team without moving folders or breaking links. |
| 2026-12-19 | A rule only one knowledge area needs stays in that knowledge area's `decisions.md`. A catalog entry is a change made for sharing, such as a new check or fetcher, which other knowledge areas can take up. Reason: a rule for one knowledge area must never reach the others. |

## Adding sources

| Date | Decision |
|---|---|
| 2026-12-20 | `check.mjs` warns `HELD_GROWING` when a knowledge area's git-ignored `held/` holds `sources.heldWarnAt` sources (5 by default in `wiki.config.json`), telling the person to go through `HELD.md` or ask for help. Never a block. Reason: git cannot see `held/`, so nothing else notices it grow. |
| 2026-12-20 | By default a source does not change after it is added. A source that keeps changing, such as a live document in an online docs tool, is updated in place with `add --replace`, never by hand. Reason: one file per source keeps ingest from rereading copies, and redaction runs on every version. |
| 2026-12-20 | A source the add agent judges unsafe or useless, or is unsure of, moves to the git-ignored `knowledge-areas/<knowledge-area>/held/` with its reason in `HELD.md`, and the add report names it. Reason: an unsafe or useless source never reaches a commit, and the report shows when the person adding sources needs help. |
| 2026-12-19 | `add` accepts any text file. A Markdown source carries its fields in front matter, and any other format gets a row in its knowledge area's `sources/ADDED.md`. Reason: front matter breaks a `.csv` or `.json` file. Binary files wait for a later discussion. |
| 2026-12-19 | A name already in a knowledge area's `sources/` is refused: `--replace` for a new version, `--name` for a different file. The add agent picks a `--name` itself, and asks before `--replace`. Reason: `--replace` overwrites, and `--name` loses nothing. |

## Ingest and pages

| Date | Decision |
|---|---|
| 2026-12-20 | At the block limit, an ingest can finish and write its open blocks to a follow-ups file, and a merge into main is refused while rows stay open. It is a pack extension behind a flag, off by default. Reason: nobody watches an ingest run. |
| 2026-12-20 | A page names a person every time, never a pronoun, "they" included. Reason: test pages guessed pronouns the sources never gave, and a name stays clear when a sentence is read alone. |
| 2026-12-20 | The writer's mistakes are caught before review: `ingest.mjs footnotes` names a meeting placed by position, and the page writer checks its own pages against a short list. Reason: in the test run the writer broke rules it had, and reviews missed them. |
| 2026-12-20 | The fact finder tags each fact as a decision, commitment, question or statement, and only the first three keep their date on the page. Reason: in the test runs, writers could not tell a decision from a statement, and dates on statements caused most blocks. |
| 2026-12-20 | Grouped ingest is a pack default: `ingest.mjs start` splits changed sources into groups, oldest first, and the agents run once per group before one commit. Reason: a backlog's first ingest overloads one writer on day one, before evolve could add a catalog fix. |
| 2026-12-20 | A page never leaves a statement hanging: a sentence that introduces what follows says what it is, such as "The sources disagree on the timeout, each with its reason". The reviewer blocks one. Reason: a test page opened a conflict with a bare "the sources disagree". |
| 2026-12-20 | A newer source replaces an older fact only when it says it changes it. Otherwise the page shows both and lists the conflict under Open questions. Reason: newest-wins drops real conflicts. The test runs' writers split on this. |
| 2026-12-20 | No gaps list ships in v1: `/ask` shows what is not in the wiki in chat only. Reason: only a person can judge when an ingest closed a gap, and trimming a hand-kept gaps file cost too much time. |
| 2026-12-20 | Every page's front matter holds `title`, `updated` and a one-line `summary`, and `index.md` shows the summary next to the title. Reason: the answerer picks pages from the index, and a title alone is a weak guide. The folder gives the kind and the footnotes give the sources. |
| 2026-12-20 | A page fix (`ingest.mjs start --fix`) or a saved answer (`--answer`) is a small ingest: it takes the lock with no sources, and the reviewer checks only the changed pages. `--answer` may change only `pages/answers/`. Reason: the guard refuses a page commit outside a run, and a full ingest is overkill. |
| 2026-12-20 | Ingest reads each committed source whose content differs from the version in the knowledge area's `ingested.json`, which holds content hashes, not commits. Reason: a squash or rebase would make a read source look unread, or the reverse. |
| 2026-12-19 | The main page kind is the subject page, and the project names its subject kind. Reason: no domain is built in. |

## Agents and keywords

| Date | Decision |
|---|---|
| 2026-12-20 | The agent never asks to push after a commit. The user says when to push. Reason: a push ask after every commit was noise. |
| 2026-12-20 | Replies to the user take the `explain-dyslexia-friendly` shape: sections under headings, one-sentence bullets, tables for options. A heading says what its section tells the user. Rejected: compact prose lines, and Google style, whose paragraphs hold too many words. |
| 2026-12-20 | The pack's `AGENTS.md` is a short map with pointers and copies no rule text. A line goes in only if `ls` or a name cannot tell it, and the map names structure, never pages or sources. Reason: every session reads it in full, and it returns after a compaction. |
| 2026-12-20 | The seed ships the `discuss` and `proof` keywords: rows in `AGENTS.md`, and `scripts/keywords.mjs`, which blocks file changes. Personal keywords live in a git-ignored `.agents/keywords.local.json`, read by the same hook as the defaults in `wiki.config.json`. Reason: the rows work where no hooks run, and a user adds keywords without touching the pack. |
| 2026-12-20 | Each agent names the cheapest model that does its job well, such as `haiku` for the redaction checker. Reason: a session on an expensive model should not pay its rate for simple work. |

## Catalogs and evolve

| Date | Decision |
|---|---|
| 2026-12-20 | Each repo has its own catalog and `evolve`. `pack/catalog/` holds wiki fixes and reaches a wiki when it is created. The root `catalog/` holds fixes for improving the starter pack. Reason: one evolve reading both would load the workshop rules into a wiki. |
| 2026-12-19 | A wiki starts from the pack's defaults. Over time evolve spots what has grown blurry and brings each case to the user with a suggestion and a question on direction. The user decides. Reason: only the user knows the direction they want. |
| 2026-12-19 | A wiki's catalogs live in its own repo: each knowledge area has its own, and a shared catalog sits over several knowledge areas, such as an organization's teams or one team's projects. A wiki never fetches from the starter repo, so `wiki.config.json` has no pointer to it. |
| 2026-12-19 | A shared extension is governing (no opt-out, owner only), default (a knowledge area may opt out by a decision row with a reason, which check lists) or optional (only knowledge areas that list it). Evolve suggests default for a rule that moves up. Reason: an early move must not bind later knowledge areas. |

## Checks

| Date | Decision |
|---|---|
| 2026-12-20 | The `session-analysis` skill stays in the workshop (`working-styles/default/skills/`). A wiki that needs it gets it later as an extension flag. Reason: it reads one person's local transcripts, so it is not a default for every wiki. |
| 2026-12-20 | The workshop log counts an unfixed break once until it is fixed, matched by rule, file and line text. Reason: the table shows how often a rule breaks, not how long a break stayed. |
| 2026-12-20 | The workshop counts its refusals plus `STATUS_LABEL`, `DECISIONS_LONG` and `DECISIONS_DUP`. `DECISIONS_MISSING` is not counted: it asks whether a row is needed, and often none is. |
| 2026-12-20 | The PR Action edits one comment on each push and lists only rules with breaks. It skips `PRIVATE_WORD`, whose list is local and whose hit would be public, and `MAIN_COMMIT`. Reason: the table is read at merge time. |
| 2026-12-20 | The pack's diary-row refusal, rule ID check and violation log are defaults a wiki may turn off, listed for the feature flags discussion. Reason: they began as workshop choices, and the pack's user decides. |
| 2026-12-20 | Violations are counted from check hits and session analysis, never the agent's own report, per rule ID. Counted: refusals and warnings that mark a break, `DECISIONS_LONG` included. In this repo a GitHub Action posts the count table on each PR. A pack wiki shows it as its user chooses. |
| 2026-12-20 | A rule with no check ends with its ID as a brace tag, `{#ONE_QUESTION}`. The guard and `check.mjs` refuse an ID used twice or not in upper case with `_`. Rejected: a "Rule: ID." sentence, longer on every line. |
| 2026-12-20 | A rule's ID is the code its check prints, written with `_`. A rule with no check gets a code in the same form, next to the rule. Rejected: numbered IDs mapped to codes. Reason: one name per rule, and no map to keep current. |
| 2026-12-20 | The workshop guard refuses a staged file whose path or text holds the profile's `USER_NAME`, like a blocklist word. The pack guard does not. Reason: the workshop is public, and a wiki's sources and pages may rightly name people. |
| 2026-12-20 | `decisions.trimAfter` in `wiki.config.json`, 30 by default, sets when `check.mjs` warns that rows added since the last `decisions trim:` commit need a review. The workshop guard reads the same field from `pack/wiki.config.json`. Reason: the workshop's file tests the pack default. |
| 2026-12-20 | A row dated later than the row above it in the same topic table refuses the commit: the workshop guard for `workshop/decisions.md`, `check.mjs` for a knowledge area's `decisions.md`. Reason: an appended row reads as the oldest. |
| 2026-12-20 | `check.mjs` warns when a knowledge area's `decisions.md` reaches a row count set in `wiki.config.json`, 100 by default. The person then trims it or asks for evolve. Reason: every session reads the file, and only a person can judge what to cut. |
| 2026-12-20 | `check.mjs` refuses a knowledge area's `decisions.md` whose Topics line and `## ` headings disagree. Reason: agents read by the Topics line, so a topic missing from it is never read. |
| 2026-12-20 | `check.mjs` reports `MAP_STALE` for a path in `AGENTS.md` that does not exist. Reason: only a structural change can break the map, and the check catches it before the commit. |
| 2026-12-20 | The guard refuses every commit while `USER_TYPE` is `reader`. A missing profile does not block. Reason: a git hook binds every harness and person, and prose binds only the agent. |
| 2026-12-19 | A behaviour that keeps going wrong becomes a check that refuses. A check the agent reports on itself becomes one a script runs, and key checks also run in the git pre-commit hook. |
| 2026-12-19 | Length stays a warning, because a decision row may need more than 300 characters. Diary style is refused: dated narration, "said/confirmed" history, or several dates in one row or status line. Reason: length can carry facts, but diary style never helps a reader. |

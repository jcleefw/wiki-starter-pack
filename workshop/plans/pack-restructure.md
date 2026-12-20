---
title: Restructure the starter pack into workshop, pack, catalog and working style
status: active
owner: Builder
created: 2026-12-19
updated: 2026-12-19
partly_supersedes:
  - workshop/plans/project-overview-from-scratch.md
decisions: workshop/decisions.md#direction-and-test-beds
---

# Plan: restructure the starter pack

The first pack was made by removing one client's content from a copy of that client's wiki repo. This plan rebuilds it by adding parts on purpose, on a clean branch, so the public repo holds no client content in its files or its history. The decisions behind it are the 2026-12-19 rows in [decisions.md](../decisions.md), "Direction and test beds". This plan does not repeat them.

## Goal

A teammate runs one command and gets a small wiki repo that works on day one. When the wiki grows messy or its knowledge areas change, the teammate runs `evolve`, which suggests tested fixes from a shared catalog. The user's own working style stays loaded in this repo while it is built.

## Target layout

```
wiki-starter-pack/            workshop: the user's working style is loaded
├── AGENTS.md                 workshop rules, loads working-styles/default
├── workshop/                 decisions, status and plans for building the pack
├── working-styles/default/   the working style: rules, hooks, skills
├── catalog/                  shared fixes, each with its mess signal, files and test
├── tests/                    synthetic client data, open-source run notes
├── scripts/start-new-wiki.mjs
└── pack/                     a new wiki repo's day-one root
    ├── README.md, PATTERN.md, AGENTS.md
    ├── wiki.config.json      settings
    ├── decisions.md          blank
    ├── catalog/installed.md  blank
    ├── knowledge-areas/<knowledge-area>/       raw, guides, pages, decisions, knowledge-area.json
    ├── shared/               knowledge used across knowledge areas
    ├── scripts/
    └── .agents/              skills incl. evolve, subagents, per-user settings
```

## Branch approach

A new `main` starts from `fce2abb`, the overview-only commit, which has no client names. `initial-pack` stays local as the source to copy from and is never pushed. Phase 1 copied the workflow files, checked for client names. From phase 2 on, pack parts are written new.

The workflow files the user relies on have no client names: the hooks, the pre-commit guard, the trim and plan checks, and the trim skills. Copying them first keeps the working style running from the first commit.

## Steps

### Phase 1: workshop and working style

1. Create `main` from `fce2abb`, then branch `restructure` from it.
2. Add a `.gitignore` for `.agents/profile.local.env`, `.agents/context-warnings.jsonl` and other local logs.
3. Copy the root `CLAUDE.md`, `.claude/settings.json` and the symlinks.
4. Split `AGENTS.md` into workshop rules and `working-styles/default/`. The workshop `AGENTS.md` loads the working style.
5. Copy the hooks, the pre-commit guard and the scripts they call. Point their paths at `workshop/`.
6. Copy `/decision-trim`, `/status-trim` and `/what-are-you-suggesting` into `working-styles/default/`.
7. Move the 2026-12-19 decision rows and this plan to `workshop/`, and run `/decision-trim`.

### Phase 2: the frame

The pack is designed fresh. `initial-pack` is reference only: its files are read for ideas and never copied, because their page types, rules and sources follow the benchmark wiki.

1. List the generic concepts the pack needs: kinds of source, kinds of page, the run steps and the roles. Name each without a domain or a source tool. The user corrects the list.
2. Rewrite `project-overview-from-scratch.md` as `pack/PATTERN.md` from that list: the stage model, knowledge areas, catalogs and `evolve`.
3. Read the rows of `wiki/content-decisions.md` and the held decision rows on `initial-pack`. Rewrite a row only if its idea is generic.

### Phase 3: the seed

1. Build the seed from `PATTERN.md` around one knowledge area folder: add, ingest, ask and check, with the redaction gate. Write each part and its test new.
2. Rewrite `start-new-wiki.mjs` to copy `pack/` and name the first knowledge area.
3. Write `pack/README.md` for a teammate new to this. It explains what a held source is and what to do with one.

#### Seed file tree

The seed is the smallest wiki that works on day one: add, ingest, ask and check. It ships no sample content. Sample data stays in `tests/`.

```
pack/
├─ AGENTS.md              short rules every session reads; points to rules/
├─ CLAUDE.md              points to AGENTS.md only
├─ PATTERN.md
├─ README.md              step 3
├─ wiki.config.json       timestamps format, subject kind
├─ installed.md           own catalog, empty at the start
├─ .gitignore             profile, local logs, held sources, the ingest lock
├─ .githooks/pre-commit   runs the guard
├─ .claude/settings.json  hooks; skills and agents linked from .agents/
├─ .agents/
│  ├─ skills/   add, ingest, ask, check
│  └─ agents/   redaction-checker, fact-finder, page-writer, reviewer, answerer
├─ rules/
│  ├─ writing-rules.md    the seed page rules, footnote format
│  ├─ redaction.md        what add removes and keeps, and when it holds
│  └─ templates/          subject, concept, how-to, saved-answer
├─ scripts/
│  ├─ lib.mjs       config, timestamps, front matter, footnotes
│  ├─ add.mjs       redaction patterns, then the commit-or-hold gate
│  ├─ ingest.mjs    start (lock, changed sources) and finish (checks, index, log)
│  ├─ check.mjs     footnotes, placeholders, front matter, links, timestamps
│  ├─ guard.mjs     the pre-commit checks
│  ├─ profile.mjs   private start-up answers
│  └─ test/
└─ knowledge-areas/
   └─ <project>/      named by the generator script, empty at the start
      ├─ knowledge-area.json     name, parent, owner
      ├─ decisions.md
      ├─ sources/
      ├─ pages/         subjects/, concepts/, how-to/, answers/
      ├─ index.md       written by scripts
      ├─ log.md         written by scripts
      └─ ingested.json  the version of each source the last ingest read
```

- The default ingest reads every source changed since the last ingest. Other strategies come later as catalog fixes.
- Left out until their "To discuss" rows settle: `evolve`, standing context and a gaps list. The working-style hooks stay in the workshop, except the keyword hook, which ships as `scripts/keywords.mjs`.

#### Seed page rules

The seed's writing-rules file starts with these rules. The page writer and the reviewer read it. They come from the generic ideas in the old content decisions.

- **No overlapping tables.** A page never holds two tables on the same rows. The writer extends the existing table, and the reviewer blocks a second one.
- **Templates set the sections.** Each page kind's template sets its sections. The writing rules live in one file, and templates never copy them.
- **Footnotes are paths.** A footnote is the source path only. Dates go only on decisions, commitments and open-question asks.
- **A question stays a question.** A fact that is unclear and already an open question is not also written as a fact. It stays a question until a source answers it.
- **Answered questions leave.** An answered open question is removed from its page.
- **Moving dates are progress.** A moved date or status is progress, not a contradiction. The page keeps the latest commitment only.
- **Today's status, not a diary.** A page states what is true now. A newer fact replaces the older one.
- **Sentence style.** Short sentences, with the condition first. A comment sits next to the fact it is about.
- **Lead-ins only when needed.** A fact section gets a one-sentence lead-in only when it is unclear without one. Watch the first test-project ingest.

### Phase 4: violation counting

1. Give each rule an ID.
2. Add the machine violation log, fed by check hits and offline session analysis.
3. Extend `diary-check` to status and decision files. Diary style blocks. Length stays a warning.
4. Make key checks refuse, and run them from the git pre-commit hook.

### Phase 5: test projects

1. Build the synthetic client project's data in `tests/`, with planted contradictions and fake personal details.
2. Pick the open-source project and run the seed on it locally.
3. Run the seed on the benchmark wiki's sources outside both repos, and compare with the benchmark wiki.

### Phase 6: catalog and `evolve`

1. Write each catalog fix with its mess signal, files and test, starting with the fixes the test runs needed.
2. Write the `evolve` skill: read the wiki's signals, match catalog fixes, show in-place and start-again options, apply what the user approves.

## Open questions

These are in [status.md](status.md), "To discuss": the mess signals and how `evolve` runs, the knowledge area details, and the open-source project.

## Done when

- `main` holds no client names in any file or commit. The pre-commit guard blocks words from the private list.
- A teammate can generate a wiki, ingest a source and query it, following `pack/README.md` alone.
- The workshop runs with the user's working style, hooks and guards.

---
title: Restructure the starter pack into workshop, pack, catalog and working style
status: active
owner: Builder
created: 2026-12-19
updated: 2026-12-19
partly_supersedes:
  - workshop/plans/project-overview-from-scratch.md
decisions: workshop/decisions.md#direction-and-scope
---

# Plan: restructure the starter pack

The first pack was made by removing one client's content from a copy of that client's wiki repo. This plan rebuilds it by adding parts on purpose, on a clean branch, so the public repo holds no client content in its files or its history. The decisions behind it are the 2026-12-19 rows in [decisions.md](../decisions.md), "Direction and scope". This plan does not repeat them.

## Goal

A teammate runs one command and gets a small wiki repo that works on day one. When the wiki grows messy or its scope changes, the teammate runs `evolve`, which suggests tested fixes from a shared catalog. The user's own working style stays loaded in this repo while it is built.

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
    ├── wiki.config.json      starter pointer, settings
    ├── decisions.md          blank
    ├── catalog/installed.md  blank
    ├── scopes/<scope>/       raw, guides, pages, decisions, scope.json
    ├── shared/               knowledge used across scopes
    ├── scripts/
    └── .agents/              skills incl. evolve, subagents, per-user settings
```

## Branch approach

A new `main` starts from `fce2abb`, the overview-only commit, which has no client names. `initial-pack` stays local as the source to copy from and is never pushed. Each part is copied in, checked for client names, and committed with its purpose.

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

### Phase 2: sort the rest of `initial-pack`

1. Show one table: every remaining file, sorted into seed, catalog, working style or drop. The user corrects it once.
2. Sort the rows of `wiki/content-decisions.md` and the held decision rows the same way. Both stay on `initial-pack`.
3. Copy each seed and catalog part with its test. A part with client names is rewritten, not copied.

### Phase 3: the seed

1. Rewrite `project-overview-from-scratch.md` as `pack/PATTERN.md`: the stage model, scopes, catalogs and `evolve`.
2. Build the seed around one scope folder: fetch, ingest, query and lint, with the redaction gate.
3. Rewrite `start-new-wiki.mjs` to copy `pack/` and write the `starter` pointer.
4. Write `pack/README.md` for a teammate new to this.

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

These are in [status.md](status.md), "To discuss": the mess signals and how `evolve` runs, the scope details, and the open-source project.

## Done when

- `main` holds no client names in any file or commit. The pre-commit guard blocks words from the private list.
- A teammate can generate a wiki, ingest a source and query it, following `pack/README.md` alone.
- The workshop runs with the user's working style, hooks and guards.

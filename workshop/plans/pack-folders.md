---
title: The pack's day-one folders
status: active
owner: Builder
created: 2026-12-22
updated: 2026-12-22
decisions: workshop/decisions.md#direction
---

# Plan: the pack's day-one folders

The pick list is "Pack folders" in [rebuild.md](rebuild.md). This plan sets the tree and the build order. Each file is written new.

## Done when

- A teammate makes a wiki by following `pack/README.md` alone.
- `pack/` holds no client content and no keywords.
- The generator copies only tracked files.

## Day-one tree

```
scripts/
├─ start-new-wiki.mjs          generator (workshop root, not in the pack)
└─ test/start-new-wiki.test.mjs
pack/
├─ CLAUDE.md                   points to AGENTS.md only
├─ AGENTS.md                   a short map, the setup-change rule, the correction loop
├─ README.md                   set-up, roles, knowledge areas
├─ wiki.config.json            timestamps, subjectKind
├─ .gitignore                  .agents/*.local.*
├─ .githooks/pre-commit        runs the guard
├─ .claude/settings.json       guard hint, profile hook
├─ scripts/
│  ├─ lib.mjs                  config and front matter
│  ├─ guard.mjs                refuses main, and a reader's commit
│  ├─ profile.mjs              USER_TYPE
│  └─ test/
└─ knowledge-areas/            empty until the generator names the first
   └─ <name>/                  knowledge-area.json, decisions.md
```

## Left out until its part

| Not in this part | Arrives with |
|---|---|
| `sources/`, `pages/`, `held/`, page lock | `add` and ingest |
| `rules/`, templates, skills, agents | their parts |
| `PATTERN.md`, `installed.md`, catalogs | the extension decision |
| Role guard for a maintainer's builder-only file | the pack guard part |
| Keywords, violation log, decision trim | cut |

## Build order

1. Decide the open question: several knowledge areas, or one (see next section).
2. `lib.mjs`, `profile.mjs` and `guard.mjs`, each with its test.
3. `wiki.config.json`, `.gitignore`, `.githooks/pre-commit`, `.claude/settings.json`, `CLAUDE.md`.
4. The knowledge area writer, then `start-new-wiki.mjs` with its test.
5. `AGENTS.md`, with the setup-change rule and the correction loop.
6. `README.md`. Check it by making a wiki from it alone.
7. Strike each finished row in [rebuild.md](rebuild.md). Update `status.md` and `decisions.md` in the same turn.

## Open question: one knowledge area or several

| Option | Effect |
|---|---|
| Several | Paths are `knowledge-areas/<name>/`. A maintainer's scope is one area. Knowledge area owner returns as a role. |
| One | Paths are flat. No `knowledge-areas/` folder. A wiki that outgrows it must move every path. |

- **Suggestion:** several. Going from several to one costs nothing. Going from one to several moves every path.
- No test run needed more than one, so the pack starts a wiki with exactly one.

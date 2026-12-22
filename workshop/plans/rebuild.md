---
title: Rebuild main in small parts
status: active
owner: Builder
created: 2026-12-22
updated: 2026-12-22
decisions: workshop/decisions.md#direction
---

# Plan: rebuild main in small parts

## Why

- The `restructure` pull request grew too large to trace.
- The phase 5 tests on `phase-5-tests` showed that many pack rules suit one kind of source and hurt another.
- So `main` is rebuilt one part per pull request, each part checked against the goal in [AGENTS.md](../../AGENTS.md).

## Parts bins

| Branch | Take from it |
|---|---|
| `restructure` | The pack, the generator, the workshop tooling |
| `phase-5-tests` | The core fixes in the following table, the run notes, the synthetic client data |

## Phase 5 core list

These fixes served every test project unchanged, so they go into the pack with their part.

| Fix | Part | Where on `phase-5-tests` |
|---|---|---|
| The secret pattern skips its own placeholder, so `add` can finish | `add` | Commit `a123ab8` |
| On a hold, the redaction checker edits nothing | `add` | Commit `334b53c` |
| The fact finder copes with an empty `decisions.md` and no `index.md` on a first ingest | Ingest | Commit `334b53c` |
| A footnote renumber command, and the reviewer reads only pages changed since its last verdict | Ingest | Commit `09d3a11` |
| A check for missing footnote definitions | Ingest | Not built. A gap in the `nodejs/TSC` run notes. |
| The main session passes the reviewer's block text as it is, never reworded | Ingest | Not built. A finding in the `nodejs/TSC` rerun notes. |

Grouped ingest is borderline. Any backlog needs it, but the group size is not settled.

## Gaps from restructure

What the rebuild lacks. Each returns as its own small pull request, not on the branch that sets up learnings. Paths are on `restructure`, under `working-styles/default/scripts/`.

| Gap | Where it was | Notes |
|---|---|---|
| Decision rows must be newest first within a table, and the commit is refused if not | `decisions-check.mjs`, code `DECISIONS_ORDER` | |
| Warn on a row over 350 characters, on an edited or removed row, on a branch with no decision row, and on wording shared by a decision row and a status line | `decisions-check.mjs` | Rules `DECISION_PLAIN` and `UPDATE_RECORDS` have no check here |
| Refuse a row that reports a conversation or holds two or more dates | `diary-check.mjs`, codes `DIARY_SAID` and `DIARY_DATES` | Backs the story `update-records` |
| Block counts in plan files | `plan-check.mjs` | Backs `NO_COUNTS` |
| Flag long, overlapping or dead-path decision rows | `decisions-trim.mjs` and the `decision-trim` skill | |
| A changed decision row takes the date of the change | Not on `restructure`. New this session. | Rule is in `AGENTS.md` with no check |
| Stale references in `learnings/`: branches, dates, commits, rows | Not on `restructure`. New this session. | The user has not yet said yes to building it |
| A push to `main` is refused, with or without host protection | Not on `restructure`. New this session. | The user has not yet said yes to building it |
| Every decision row links to a story that exists | Not on `restructure`. New this session. | A script check |
| ~~Each story's front matter has its keys, a `decided` story has a rule or a linked decision row, and the rule, the story and the index link to each other. A story with `rule: none` is skipped. An agent compares a story's `summary` with its rule.~~ | ~~Not on `restructure`. New this session.~~ | ~~A script check~~ |
| ~~Flag finished lines and scratch paths in `status.md`~~ | ~~`status-trim.mjs` and the `status-trim` skill~~ | |
| The rest of `restructure`: its `AGENTS.md` rules, skills and checks, compared with this branch | Not compared | Done by listing each rule with no check here |

## Becomes a learning, not a pack rule

Each of these helped one kind of source and hurt or meant nothing to another.

| Phase 5 rule | Helped | Hurt or not needed |
|---|---|---|
| Dates only on decisions, commitments and questions | Meeting minutes | Design proposals, whose filing date is a real fact |
| Name every person, never a pronoun | Sources full of people | Sources that name no people |
| The check for a meeting placed by position | Meeting minutes | Every other kind |
| A newer source settles a conflict only when it says so | A client project | A team where the latest spec wins |
| Follow-ups at the block limit | Unwatched runs | Needs branch protection |
| Redaction on every file | Client sources | Public sources |

## Story shape

A learning opens with a summary: the rule and its reason in brief. The story follows, for a reader with no background. The live shape is in [learnings/README.md](../../learnings/README.md).

A worked example, for the date rule:

> **The sources.** We tested the wiki on two public collections. The first was the meeting notes of an open-source project's steering group: who spoke, what they raised and what the group agreed. The second was a set of design proposals from a programming language project, each filed on a date.
>
> **What went wrong.** On the meeting notes, pages put a date on nearly every sentence, such as "On 12 March, a member said the release was late" (a made-up example). Most were one person's comment, not a decision. The pages read like a diary, and the reviewer blocked most of them.
>
> **What we tried.** The fact finder labelled each fact as a decision, a commitment, a question or a statement, and only the first three kept a date. Date blocks became rare, though not zero.
>
> **What it broke.** On the proposals, the same rule took the filing date off every page. For a proposal, that date shows which came first and which replaced another.
>
> **Why.** In meeting notes the date belongs to the conversation. In a proposal it belongs to the document.
>
> **What to do.** Use the rule for conversations: meetings, threads, emails. Keep the date for sources whose date is part of what they are: proposals, specs, releases.

## Pack picks

What each pack part takes from the parts bins. A row is filled when its part starts. Paths are on `restructure` unless a row says otherwise. Each part is written new: a file listed here is read for ideas and is never copied whole.

| Verdict | Means |
|---|---|
| Take | Keep the idea as it is |
| Rewrite | Keep part of it, named in the note |
| Cut: personal | One user's way of working. It may return as an extension a wiki turns on. |
| Cut: workshop | Serves building the pack, not a wiki |

### Pack folders

| Item | Verdict | Note |
|---|---|---|
| ~~`pack/CLAUDE.md`~~ | ~~Take~~ | ~~Points to `AGENTS.md` only~~ |
| ~~`pack/.githooks/pre-commit`~~ | ~~Take~~ | ~~Runs the guard~~ |
| ~~`scripts/start-new-wiki.mjs` (root) and its test~~ | ~~Take~~ | ~~Copies only tracked files, keeps links, and commits on `main` before the guard turns on~~ |
| ~~`pack/scripts/knowledge-area.mjs` and the `knowledge-areas/` layout~~ | ~~Take~~ | ~~Open: several knowledge areas per wiki, from the Strip-back sketch~~ |
| ~~`pack/README.md`~~ | ~~Rewrite~~ | ~~Keep set-up, roles and knowledge areas. Cut sections for parts not built yet.~~ |
| ~~`pack/AGENTS.md`~~ | ~~Rewrite~~ | ~~Keep the short-map shape. Cut the keywords table and `RULE_ID_TAG`.~~ |
| `pack/PATTERN.md` | Rewrite | A trimmed model doc ships with the layout part. Stages, catalogs and evolve wait for the extension decision, and so does the split into `AGENTS.md` rules and learnings. |
| ~~`pack/wiki.config.json`~~ | ~~Rewrite~~ | ~~Keep `timestamps` and `subjectKind`. `sources.heldWarnAt` arrives with `check`, the only step that reads it.~~ |
| ~~`pack/.gitignore`~~ | ~~Rewrite~~ | ~~Keep `.agents/*.local.*`. The `held/` and lock lines arrive with their parts.~~ |
| ~~`pack/.claude/settings.json`~~ | ~~Rewrite~~ | ~~Keep the guard hint and the profile hook~~ |
| ~~`pack/scripts/guard.mjs`~~ | ~~Rewrite~~ | ~~Keep the `main` and reader refusals. The page lock arrives with ingest.~~ |
| ~~`pack/scripts/profile.mjs`~~ | ~~Rewrite~~ | ~~Keep `USER_TYPE`. Cut the name question. The time zone arrives with conversation sources, which are not in the seed.~~ |
| ~~`pack/scripts/lib.mjs`~~ | ~~Rewrite~~ | ~~Only what this part calls: config and front matter~~ |
| `pack/scripts/keywords.mjs`, keywords in config and settings | Cut: personal | `discuss` and `proof` stay in `working-styles/default/`. The hook returns there. |
| Decision trim settings in `wiki.config.json` | Cut: workshop | |
| `pack/scripts/violations.mjs` | Cut: workshop | The violation log |
| `workshop/plans/pack-restructure.md` | Read only | Its layout and seed tree feed this part. Its done-when becomes this part's: a teammate makes a wiki by following `pack/README.md` alone. |
| `workshop/plans/project-overview-from-scratch.md` | Read only | Superseded, and its examples follow the benchmark wiki. Its "extension point" term feeds the extension decision. |

### Restructure decision rows for this part

The `restructure` rows return only with a verdict, so no personal preference comes back by accident.

| Row on `restructure` | Verdict |
|---|---|
| ~~`pack/` is a new wiki's root, and each person's answers stay in a git-ignored file~~ | ~~Take~~ |
| ~~One timestamp format, set in `wiki.config.json`~~ | ~~Take~~ |
| ~~The roles: Reader, Maintainer, Builder, Knowledge area owner~~ | ~~Take, cut to reader, maintainer and builder~~ |
| ~~A project starts by cloning the starter repo and running the generator. Rejected: a template repo.~~ | ~~Take~~ |
| ~~A knowledge area: name, flat folders, parent in `knowledge-area.json`, Topics line in `decisions.md`~~ | ~~Take~~ |
| ~~The pack's `AGENTS.md` is a short map~~ | ~~Take~~ |
| ~~The guard refuses every commit for a reader~~ | ~~Take~~ |
| `MAP_STALE` for a dead path in `AGENTS.md` | Take, with `check` |
| Replies take the `explain-dyslexia-friendly` shape | Cut: personal |
| The agent never asks to push | Cut: personal |
| The seed ships `discuss` and `proof` | Cut: personal. They stay in `working-styles/default/`. |
| Rule ID tags, the violation log, decision trim and row limits | Cut: workshop. Candidates for extensions. |

### Learnings from this part

A story is written only when the reason is not clear from the rule.

| Candidate story | Reason it holds |
|---|---|
| ~~Why "knowledge area" and not "scope"~~ | ~~"Scope" clashes with "scope of work" in sources. Someone may propose it again.~~ |
| ~~Why the pack's `AGENTS.md` is a short map~~ | ~~Every session reads it in full, and it returns after a compaction~~ |
| ~~Why the generator copies only tracked files~~ | ~~No local or private file reaches a new wiki~~ |

## Strip-back sketch

A first guess from the file list on `restructure`. Check each file when its part is built.

| Keep: the loop | Cut from the pack |
|---|---|
| `add` skill, `add.mjs`, redaction rules and checker | `keywords.mjs`: discuss and proof are a working style |
| `ingest` skill, `ingest.mjs`: lock, groups, footnotes | `violations.mjs`: the violation log |
| Fact finder, page writer, reviewer | Decision trim settings in `wiki.config.json` |
| `ask` skill and answerer | `PATTERN.md`'s long prose, split into `AGENTS.md` and learnings |
| `check.mjs`, `guard.mjs`, page templates | `profile.mjs`, unless a key is needed on day one |

Decided: several knowledge areas per wiki. See [decisions.md](../decisions.md#direction).

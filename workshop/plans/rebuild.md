---
title: Rebuild main in small parts
status: active
owner: Builder
created: 2026-12-22
updated: 2027-01-01
decisions: workshop/decisions.md#direction
---

# Plan: rebuild main in small parts

## Why

- The `restructure` pull request grew too large to trace.
- The phase 5 tests on `phase-5-tests` showed that many pack rules suit one kind of source and hurt another.
- So `main` is rebuilt one part per pull request, each part checked against the goal in [AGENTS.md](../../AGENTS.md).

## What's next

Work goes PR by PR. A PR is ready when nothing is left to settle. Otherwise its open items are discussed when its turn comes, before any code.

| Item | State | Settle before it starts |
|---|---|---|
| Ingest step 5: page checks | Ready after step 4 merges | Step 5: what the page checks cover when page kinds are not fixed. |
| Ingest step 6: `ingest.mjs` | Needs discussion | Whether `--fix` is an extension. Whether grouped ingest stays core, and its group size. |
| Ingest step 7: footnote renumber | Ready | Nothing. |
| Ingest step 8: positional phrases | Needs discussion | The rule's name, its story and the plain comment. |
| Ingest step 9: skill and agents | Needs discussion | Where `rules/writing-rules.md` goes. The agents read it first. |
| `DECISIONS_TOPICS` | Needs discussion | Its purpose. The user has not yet seen why it is needed. |
| Diary extension, rule IDs, `MAP_STALE`, `HELD_GROWING` | Ready, after ingest | Nothing. Placed when their turn comes. |
| A pack link from a rule to a story | Needs discussion | The pack has no `learnings/` folder. The status row about public learnings covers it. |
| The rows in Gaps from restructure that say the user has not yet said yes | Needs discussion | A yes or no on each, when ingest is done. |

## Parts bins

| Branch | Take from it |
|---|---|
| `restructure` | The pack, the generator, the workshop tooling |
| `phase-5-tests` | The core fixes in the following table, the run notes, the synthetic client data |

## Phase 5 core list

These fixes served every test project unchanged, so they go into the pack with their part.

| Fix | Part | Where on `phase-5-tests` |
|---|---|---|
| The fact finder copes with an empty `decisions.md` and no `index.md` on a first ingest | Ingest | Commit `334b53c` |
| A footnote renumber command, and the reviewer reads only pages changed since its last verdict | Ingest | Commit `09d3a11` |
| A check for missing footnote definitions | Ingest | Not built. A gap in the `nodejs/TSC` run notes. |
| The main session passes the reviewer's block text as it is, never reworded | Ingest | Not built. A finding in the `nodejs/TSC` rerun notes. |

Grouped ingest is borderline. Any backlog needs it, but the group size is not settled.

## Ingest in small PRs

Ingest, `check` and their helpers come from `phase-5-tests` as small pull requests, one purpose each, in this order. A helper ships with the check or command that uses it, so none is dead code. Each PR is tested with a sample ingest. When a test is run again on the same source, compare it with the best earlier run and fix anything missed. Report only the result, such as "corrected 1 missed from previous run". If nothing was missed, say nothing. If a miss can't be fixed, tell the user, because it could leave client data in a page. Each part is read, fitted to the goal in [AGENTS.md](../../AGENTS.md) and rewritten, never copied whole.

| Step | PR holds | Notes |
|---|---|---|
| ~~1~~ | ~~The `check` runner, `readText`, `walk`, `PLACEHOLDER_BAD` and `ADDED_ROW_*`~~ | ~~Built. They run on what `add` writes today, so only sources are checked. `PLACEHOLDER_LEFT` (a template field left unfilled) needs pages, so it moves to step 5. The `ADDED_ROW_*` rows are not timestamp-checked until step 2.~~ |
| ~~2~~ | ~~`parseTimestamp`, `isTimestamp` and `TIMESTAMP_BAD`~~ | ~~Built. `TIMESTAMP_BAD` checks the `ADDED.md` rows and the `added` field of a Markdown source. The `created` and `updated` fields of a page join it in step 5.~~ |
| ~~3~~ | ~~`parseFootnotes`, `isPathTarget` and the `FOOTNOTE_*` checks~~ | ~~Built. The checks read the footnotes of each page under `pages/` and nothing else on a page, so the rest of the page checks wait for step 5.~~ |
| ~~4~~ | ~~The default page style and the basics of ingestion: a build spec or an ingest sub agent~~ | ~~The default style has a flat `pages/` folder and no fixed page kinds, so the `subject`, `concept` and `how-to` templates and the `saved-answer` template are cut. The build spec is `pack/rules/ingest.md`, which the ingest agent of step 9 wraps.~~ |
| 5 | The page checks `FRONT_MATTER_*`, `LINK_BROKEN` and `PLACEHOLDER_LEFT` | Pages exist once ingest does. |
| 6 | `ingest.mjs`, its tests and the guard's page lock | Cut the `--answer` run. `--fix` and `ingest.groupSize` are open. It needs a time zone helper, as `add` has. It stamps the `created` and `updated` of a page itself, so the ingest agent never picks a date. |
| 7 | `renumberFootnotes` and the `footnotes` command | |
| 8 | `positionalPhrases`, its rule line and its story | See the following table. |
| 9 | The `ingest` skill, the fact finder, the page writer and the reviewer | Their answer parts are cut. It needs a fresh-session run, as `add` still does. |

Each of these is its own PR, placed when its turn comes:

| PR | Holds | Notes |
|---|---|---|
| Diary extension | `DIARY_SAID` and `DIARY_DATES` | An optional extension in `pack/extensions/diary-check/`, off by default. Backs the story `update-records`. |
| `DECISIONS_TOPICS` | The check that the Topics line and the `##` headings agree | Details later. |
| Rule IDs | `RULE_ID_BAD`, `RULE_ID_DUP` | |
| Map | `MAP_STALE` | A path in the pack `AGENTS.md` must exist. Skip optional and option-only paths. |
| Held | `HELD_GROWING` and `sources.heldWarnAt` | |

Left out: `DECISIONS_ORDER`, until a case shows rows in the wrong order. The written rule in `knowledge-area.mjs` does the job.

### Positional phrases

- The rule covers any writing: a page is read in any order, so "a later meeting" or "the previous email" means nothing on its own.
- The check stays on meetings, sessions, calls and weeks until a test run shows another noun.
- It ships because it is a common mistake in LLM writing, and the wiki-test cache gives a source to test it on.
- The story holds the `nodejs/TSC` rerun cases. Its rule line and the story link are written in that PR.
- Open: the rule's name. The phase 5 tag `DATES_ONLY_ON_DECISIONS` joins two rules, and the name of a rule with a check is the code its check prints.
- The comment on the function is rewritten in plain words, with an example.

## Gaps from restructure

What the rebuild lacks. Each returns as its own small pull request, not on the branch that sets up learnings. Paths are on `restructure`, under `working-styles/default/scripts/`.

| Gap | Where it was | Notes |
|---|---|---|
| Decision rows must be newest first within a table, and the commit is refused if not | `decisions-check.mjs`, code `DECISIONS_ORDER` | The workshop has it as a flag in `decisions-trim.mjs`, which refuses nothing. Left out of the pack for now. See Ingest in small PRs. |
| Warn on a row over 350 characters, on an edited or removed row, on a branch with no decision row, and on wording shared by a decision row and a status line | `decisions-check.mjs` | Rules `DECISION_PLAIN` and `UPDATE_RECORDS` have no check here |
| Refuse a row that reports a conversation or holds two or more dates | `diary-check.mjs`, codes `DIARY_SAID` and `DIARY_DATES` | Backs the story `update-records`. The pack gets it as an extension. |
| Block counts in plan files | `plan-check.mjs` | Backs `NO_COUNTS` |
| ~~Flag long, overlapping or dead-path decision rows~~ | ~~`decisions-trim.mjs` and the `decision-trim` skill~~ | |
| A changed decision row takes the date of the change | Not on `restructure`. New this session. | Rule is in `AGENTS.md` with no check |
| Stale references in `learnings/`: branches, dates, commits, rows | Not on `restructure`. New this session. | The user has not yet said yes to building it |
| A push to `main` is refused, with or without host protection | Not on `restructure`. New this session. | The user has not yet said yes to building it |
| Every decision row links to a story that exists | Not on `restructure`. New this session. | A script check |
| The rest of `restructure`: its `AGENTS.md` rules, skills and checks, compared with this branch | Not compared | Done by listing each rule with no check here |

## Becomes a learning, not a pack rule

Each of these helped one kind of source and hurt or meant nothing to another.

| Phase 5 rule | Helped | Hurt or not needed |
|---|---|---|
| Dates only on decisions, commitments and questions | Meeting minutes | Design proposals, whose filing date is a real fact |
| Name every person, never a pronoun | Sources full of people | Sources that name no people |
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

Before proposing a part, show the user the smallest version that meets the goal, then list what the old version adds and which of those are personal choices.

| Verdict | Means |
|---|---|
| Take | Keep the idea as it is |
| Rewrite | Keep part of it, named in the note |
| Cut: personal | One user's way of working. It may return as an extension a wiki turns on. |
| Cut: workshop | Serves building the pack, not a wiki |

### Pack folders

| Item | Verdict | Note |
|---|---|---|
| `pack/PATTERN.md` | Rewrite | A trimmed model doc ships with the layout part. Stages, catalogs and evolve wait for the extension decision, and so does the split into `AGENTS.md` rules and learnings. |
| ~~`pack/scripts/keywords.mjs`, keywords in config and settings~~ | ~~Cut: personal~~ | ~~`discuss` and `proof` stay in `working-styles/default/`. The hook returns there.~~ |
| ~~Decision trim settings in `wiki.config.json`~~ | ~~Cut: workshop~~ | |
| ~~`pack/scripts/violations.mjs`~~ | ~~Cut: workshop~~ | ~~The violation log~~ |
| `workshop/plans/pack-restructure.md` | Read only | Its layout and seed tree feed this part. Its done-when becomes this part's: a teammate makes a wiki by following `pack/README.md` alone. |
| `workshop/plans/project-overview-from-scratch.md` | Read only | Superseded, and its examples follow the benchmark wiki. Its "extension point" term feeds the extension decision. |

### Restructure decision rows for this part

The `restructure` rows return only with a verdict, so no personal preference comes back by accident.

| Row on `restructure` | Verdict |
|---|---|
| `MAP_STALE` for a dead path in `AGENTS.md` | Take, as its own PR after `check` |
| Replies take the `explain-dyslexia-friendly` shape | Cut: personal |
| The agent never asks to push | Cut: personal |
| The seed ships `discuss` and `proof` | Cut: personal. They stay in `working-styles/default/`. |
| Rule ID tags, the violation log, decision trim and row limits | Cut: workshop. Candidates for extensions. |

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

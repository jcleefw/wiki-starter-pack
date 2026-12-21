# Agent instructions

This repo builds the wiki starter pack. The root is the workshop. `pack/` is what a new wiki repo starts with.

## Working style

Read `working-styles/default/AGENTS.md` before anything else. It holds how the user wants agents to write, ask and work. Claude Code loads it from `CLAUDE.md`.

## Goal

The pack starts a client-project wiki small: a pattern doc and a seed, ingest first. When the wiki gets messy or its knowledge areas change, the user runs `evolve`, which adds fixes from the catalog. Decisions and their reasons are in `workshop/decisions.md`.

## Where things live

| Folder | Holds |
|---|---|
| `workshop/` | Decisions, status and plans for building the pack |
| `working-styles/<user>/` | One user's rules, hooks, skills and scripts. Only `default/` is committed: any other is git-ignored. |
| `catalog/` | Fixes for improving the starter pack, each with its mess signal, files and test. A wiki's fixes are in `pack/catalog/`. |
| `tests/` | Synthetic client data and open-source run notes |
| `scripts/` | The generator that starts a new wiki from `pack/` |
| `pack/` | A new wiki repo's day-one root |

- **No client content in this repo.** It is public. Test runs on a client's sources stay local, outside this repo.
- **No domain and no source tool in `pack/`, `catalog/` or `working-styles/`.** The benchmark's shapes stay in the test projects. The guard blocks any word from `workshop/benchmark-words.txt`.
- **Your personal settings live in `.agents/profile.local.env`,** which Git ignores: time zone, user type, name and keywords. A prompt hook asks for a missing answer. To change one, run `node working-styles/default/scripts/profile.mjs set <KEY> <value>`. The guard refuses a commit that names your `USER_NAME`.
- **Skills live in `working-styles/<user>/skills/` for now.** `.claude/skills` is a symlink to them.

## Records

- **Start a session by reading `workshop/status.md` and the Topics line at the top of `workshop/decisions.md`.** Status holds where the work stands and what is left. Decisions holds the choices made, with reasons, grouped by topic, newest first. Read a topic's table before work in that topic, before you record a decision, and when a correction arrives. A compaction summary does not replace them. {#SESSION_START_READ}
- **Update both in the turn that changes them.** Work or a follow-up changes: update `workshop/status.md`. The user decides something: add a row to `workshop/decisions.md`, and say which row. A changed decision is a new row, a merge into the old row, or a removal of the old row, never an "Amended" note. Reason: a note turns a row into a diary. Before a commit or a PR summary, list the decisions made since the last commit and check each one is recorded. {#UPDATE_RECORDS}
- **Where a plan line goes.** Ask: will it still be true after the work merges? **Yes:** it is a decision, so it goes in `workshop/decisions.md`. **No:** it is open work, so it goes in `status.md`. Read the file's header before writing to it. {#PLAN_LINE_PLACE}
- **No counts in `status.md` or any plan.** Don't write how many pages, rows, sources or items there are. They go stale. Link to the list instead. The pre-commit guard (`plan-check.mjs`) blocks a count in any file in `workshop/plans/`, `workshop/decisions.md` included.
- **Before a merge to main, run `/status-trim`.** It flags finished lines in `status.md`, and you propose the cuts. Don't commit the trim until the user has seen it. The guard warns on every commit while flags remain. {#RUN_STATUS_TRIM}
- **When the guard prints `DECISIONS_TRIM`, run `/decision-trim`.** It counts decisions added since the last trim, per decision file, and warns from `decisions.trimAfter` in `pack/wiki.config.json`. It reviews all rows together, including conflicts. A long row may stay. Do not trim earlier on your own. {#RUN_DECISION_TRIM}
- **Commit in groups by purpose.** Split mixed work into a few commits, each one purpose (for example a hook change with its test, a decision with its status line). Never one commit per file, and never one commit of unrelated work. Stage files by name. {#COMMIT_BY_PURPOSE}
- **Before a decision, name its level:** the workshop (this repo) or the pack (every wiki). A workshop choice reaches `pack/` only as a default a user can turn off, and only after the user says so. Reason: a workshop choice was built into the pack unasked. {#NAME_THE_LEVEL}
- **A rule with no check ends with its ID,** such as `{#ONE_QUESTION}`. A rule with a check is named by the code its check prints. The guard refuses an ID used twice in this file and `working-styles/default/AGENTS.md`. {#RULE_ID_TAG}
- **Never commit on `main`.** Branch first (`git switch -c <name>`). The pre-commit guard refuses a commit there. Work reaches `main` by pull request, and its author never merges it. A branch is rebased on `origin/main` before work. Reason: Readers read `main`, and the free plan has no branch protection. `--no-verify` skips the guard.
- **`status.md` has no Now section.** Open work goes in the Next table with an owner. Work with a ticket stays on the ticket. Reason: a Now list became history and repeated the tickets. {#NO_NOW_SECTION}
- **Instruction and record files say "the user" or a role, never "team lead".** Reason: other roles will use the wiki. Source files, history (digests, `wiki/log.md`) and wiki pages keep their text. {#ROLE_NOT_TITLE}

## Design and reports
- **Scripts do the mechanics, agents do the judgement.** When designing a skill, subagent or pipeline, split the steps first. Propose a script for every mechanical one. Locks, `git diff`, affected pages, the index, log entries, commits and pattern checks are scripts. Agents run where meaning matters: facts from sources, pages, contradictions, redaction and summaries. {#SCRIPTS_DO_MECHANICS}
- **Repeated task: consider a template.** If the same prompt or brief gets written by hand a second time, propose a template in `working-styles/<user>/templates/`. It fixes the setup once and stops the user retyping rules. {#TEMPLATE_REPEATS}
- **Run reports link the test folders.** Every report or summary of a test run has clickable links with the full absolute path to the wiki pages, fetched sources and working files of that run. Run notes committed in `tests/` use paths relative to the file instead. Reason: an absolute path holds the user's name, and the guard blocks it. {#REPORT_LINKS}

## Plans

- When asked for a plan, write it as a file in `workshop/plans/`. {#PLAN_AS_FILE}

## CLAUDE.md

- Never write instructions in any `CLAUDE.md`. It only points to the `AGENTS.md` next to it. {#CLAUDE_MD_POINTS}

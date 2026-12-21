# Agent instructions

This repo builds the wiki starter pack. The root is the workshop, where the pack is built. The pack itself arrives in a later part.

## Working style

Read `working-styles/default/AGENTS.md` before anything else. It holds how the user wants agents to write, ask and work. Claude Code loads it from `CLAUDE.md`.

## Goal

The pack is a starting point for a team's client-project wiki, where every fact is traceable to its source and safe to share. A part belongs in the pack only if it serves the team, the source trail or safety. Decisions and their reasons are in `workshop/decisions.md`.

## Where things live

| Folder | Holds |
|---|---|
| `workshop/` | Decisions and status for building the pack |
| `scripts/` | Only what runs by default: the guard, the prompt hook and their helpers, with tests. Anything optional lives elsewhere. |
| `working-styles/<user>/` | One user's working style: how agents write and work. Only `default/` is committed: any other is git-ignored. |
| `.githooks/` | The pre-commit hook, which runs `scripts/guard.mjs` |

- **No client content in this repo.** It is public. Test runs on a client's sources stay local, outside this repo. The guard blocks any word in the private, git-ignored `.agents/blocklist.local.txt`. {#NO_CLIENT_CONTENT}
- **Your name lives in `.agents/profile.local.env`,** which Git ignores. A prompt hook asks for it while it is missing. To change it, run `node scripts/profile.mjs set USER_NAME <value>`. The guard refuses a commit that names your `USER_NAME`.
- **The same prompt hook turns on the guard** in a clone where it is off. Without an agent, run `node scripts/guard.mjs install` once per clone.

## Records

- **Start a session by reading `workshop/status.md` and the Topics line at the top of `workshop/decisions.md`.** Status holds where the work stands and what is left. Decisions holds the choices made, with reasons, grouped by topic, newest first. Read a topic's table before work in that topic, before you record a decision, and when a correction arrives. A compaction summary does not replace them. {#SESSION_START_READ}
- **Update both in the turn that changes them.** Work or a follow-up changes: update `workshop/status.md`. The user decides something: add a row to `workshop/decisions.md`, and say which row. A changed decision is a new row, a merge into the old row, or a removal of the old row, never an "Amended" note. Reason: a note turns a row into a diary. Before a commit or a PR summary, list the decisions made since the last commit and check each one is recorded. {#UPDATE_RECORDS}
- **Where a plan line goes.** Ask: will it still be true after the work merges? **Yes:** it is a decision, so it goes in `workshop/decisions.md`. **No:** it is open work, so it goes in `status.md`. Read the file's header before writing to it. {#PLAN_LINE_PLACE}
- **No counts in `status.md` or any plan.** Don't write how many pages, rows, sources or items there are. They go stale. Link to the list instead. {#NO_COUNTS}
- **Commit in groups by purpose.** Split mixed work into a few commits, each one purpose (for example a hook change with its test, a decision with its status line). Never one commit per file, and never one commit of unrelated work. Stage files by name. {#COMMIT_BY_PURPOSE}
- **Before a decision, name its level:** the workshop (this repo) or the pack (every wiki). A workshop choice reaches the pack only as a default a user can turn off, and only after the user says so. Reason: a workshop choice was built into the pack unasked. {#NAME_THE_LEVEL}
- **A rule with no check ends with its ID,** such as `{#ONE_QUESTION}`. A rule with a check is named by the code its check prints. {#RULE_ID_TAG}
- **Never commit on `main`.** Branch first (`git switch -c <name>`). The pre-commit guard refuses a commit there. Work reaches `main` by a small pull request, one part at a time, and its author never merges it. A branch is rebased on `origin/main` before work. Reason: readers read `main`, and the free plan has no branch protection. `--no-verify` skips the guard.
- **`status.md` has no Now section.** Open work goes in the Next table with an owner. Work with a ticket stays on the ticket. Reason: a Now list became history and repeated the tickets. {#NO_NOW_SECTION}
- **Instruction and record files say "the user" or a role, never "team lead".** Reason: other roles will use the wiki. {#ROLE_NOT_TITLE}

## Design

- **Scripts do the mechanics, agents do the judgement.** When designing a skill, subagent or pipeline, split the steps first. Propose a script for every mechanical one. Locks, `git diff`, affected pages, the index, log entries, commits and pattern checks are scripts. Agents run where meaning matters: facts from sources, pages, contradictions, redaction and summaries. {#SCRIPTS_DO_MECHANICS}

## Plans

- When asked for a plan, write it as a file in `workshop/plans/`. {#PLAN_AS_FILE}

## CLAUDE.md

- Never write instructions in any `CLAUDE.md`. It only points to the `AGENTS.md` next to it. {#CLAUDE_MD_POINTS}

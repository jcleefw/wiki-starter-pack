# Agent instructions

This repo builds the wiki starter pack. The root is the workshop, where the pack is built. The pack itself arrives in a later part.

## Working style

Read `working-styles/default/AGENTS.md` before anything else. It holds how the user wants agents to write, ask and work. Claude Code loads it from `CLAUDE.md`.

## Goal

The pack is a starting point for a team's client-project wiki, where every fact is traceable to its source and safe to share. A part belongs in the pack only if it serves the team, the source trail or safety. Decisions and their reasons are in `workshop/decisions.md`.

## Where things live

| Folder | Holds |
|---|---|
| `workshop/` | Decisions and status for building the pack, and the script and skill that trim the status |
| `scripts/` | Only what runs by default: the guard, the prompt hook and their helpers, with tests. Anything optional lives elsewhere. |
| `working-styles/<user>/` | One user's working style: how agents write and work. Only `default/` is committed: any other is git-ignored. |
| `.githooks/` | The pre-commit hook, which runs `scripts/guard.mjs` |

- **No client content is ever committed.** The repo is public. Test runs on a client's sources stay local, outside this repo. A builder may keep a private cache of an unredacted source in `.agents/cache/`, which Git ignores. The guard blocks any word in the private, git-ignored `.agents/blocklist.local.txt`.
- **Your role and name live in `.agents/profile.local.env`,** which Git ignores. A prompt hook asks for each while it is missing. Pasted chat times follow the pasting machine's zone. To change one, run `node scripts/profile.mjs set <KEY> <value>`. The guard refuses a commit that names your `USER_NAME`. Story: [private-profile](learnings/private-profile.md). {#PRIVATE_PROFILE}
- **The same prompt hook turns on the guard** in a clone where it is off. Without an agent, run `node scripts/guard.mjs install` once per clone.

## Repo rules

These hold whatever working style a user picks. They protect the records and the decisions.

- **No memory outside the repo.** Never save to Claude's auto-memory (`~/.claude/.../memory/`). A rule, preference or fact goes in this repo (`AGENTS.md`, `workshop/decisions.md`, a guide or the wiki), where the user can see it and check it. {#NO_OUTSIDE_MEMORY}
- **Correction loop: run all four steps, whatever step the user starts at.** A correction can arrive at step 1, 2, 3 or 4. Once it starts, continue to the end without being told the next step. {#CORRECTION_LOOP}
  1. **Judge.** Is it new, or a repeat of a rule? Name the rule.
  2. **Fix.** Correct what was pointed at, and look for the same fault elsewhere.
  3. **Enforce.** A repeat means the prose rule did not hold: propose a check (script, lint rule or hook) and say what it looks at. A new one: write the rule where it belongs.
  4. **Record.** A decision goes in the decision file the repo's `AGENTS.md` names. A follow-up goes in its status file.
  - End the reply with one line per step: done, or not needed and why.
- **Check before you claim.** Before I state a fact from outside data, the wiki, fetched sources, a chat thread or the code, I run the "proof" step on myself: I read the source this turn and quote file and line. If I did not read it, I write "not checked", "I infer" or "not shown". {#CHECK_BEFORE_CLAIM}
  - **Run it for:** a fact the user will act or decide on, a fact about what a page, source or file holds, a correction of an earlier claim, an answer to "what does X say".
  - **Also run it for:** git state (pushed, PR open, branch), a claim taken from a summary or snapshot about what the user ruled, and a proposal of a new name, command or mechanism (search for an existing one and cite file and line).
  - **Skip it for:** my recommendation or opinion, something the user said that I can quote from this conversation, a source already quoted this turn, process talk (next step, my own work status).
  - **Comparing sources:** give the outside party's API doc, the test page and the project's own code on separate lines, each named. Never merge them into one claim.
  - **Cost:** one quote line per fact, never one per sentence.

## Records

- **Start a session by reading `workshop/status.md` and the Topics line at the top of `workshop/decisions.md`.** Status holds where the work stands and what is left. Decisions holds the choices made, with reasons, grouped by topic, newest first. Read a topic's table before work in that topic, before you record a decision, and when a correction arrives. After a compaction, read them again: the summary is not a record. Story: [session-start-read](learnings/session-start-read.md). {#SESSION_START_READ}
- **Update both in the turn that changes them.** Work or a follow-up changes: update `workshop/status.md`. The user decides something: add a row to `workshop/decisions.md`, and say which row. Change the row, merge into it or remove it. Never add an "Amended" note, and date the row by its last change. Story: [update-records](learnings/update-records.md). {#UPDATE_RECORDS}
- **Where a plan line goes.** Ask: will it still be true after the work merges? **Yes:** it is a decision, so it goes in `workshop/decisions.md`. **No:** it is open work, so it goes in `status.md`. Read the file's header before writing to it. {#PLAN_LINE_PLACE}
- **No counts in `status.md` or any plan.** Don't write how many pages, rows, sources or items there are. They go stale. Link to the list instead. Story: [no-counts](learnings/no-counts.md). {#NO_COUNTS}
- **Commit in groups by purpose.** Split mixed work into a few commits, each one purpose (for example a hook change with its test, a decision with its status line). Never one commit per file, and never one commit of unrelated work. Stage files by name. Story: [commit-by-purpose](learnings/commit-by-purpose.md). {#COMMIT_BY_PURPOSE}
- **Before a decision, name its level:** the workshop (this repo) or the pack (every wiki). A workshop choice reaches the pack only as a default a user can turn off, and only after the user says so. Story: [name-the-level](learnings/name-the-level.md). {#NAME_THE_LEVEL}
- **Every rule has one name.** A rule with a check is named by the code its check prints. A rule with no check gets a name as a tag at the end of its line, such as `{#RULE_NAME}`. Story: [rule-names](learnings/rule-names.md). {#RULE_ID_TAG}
- **Never commit on `main`.** Branch first (`git switch -c <name>`). The pre-commit guard refuses a commit there. Work reaches `main` by a small pull request, one part at a time, and its author never merges it. A branch is rebased on `origin/main` before work. `--no-verify` skips the guard. Story: [no-commits-on-main](learnings/no-commits-on-main.md).
- **Never change the branch without saying so first.** Updating a record or trimming a file never needs a new branch. Work for the open branch's PR stays on that branch unless the user says otherwise. Before any `git switch` or `git checkout`, name the branch and why. A `PreToolUse` hook (`scripts/hooks/branch-switch.mjs`) asks the user to approve each one. {#BRANCH_SWITCH_ASK}
- **`status.md` has no Now section.** Open work goes in the Next table with an owner. Work with a ticket stays on the ticket. Story: [no-now-section](learnings/no-now-section.md). {#NO_NOW_SECTION}
- **`status.md` holds no git state.** Unpushed commits, open pull requests and what a PR description still says show in git and on the host: they are not rows. {#NO_GIT_STATE_ROWS}
- **Instruction and record files name a person by role, or say "the user".** Name a person only when a people file resolves the name, and give the role with it. The role comes from `USER_TYPE` in the profile. Story: [role-not-title](learnings/role-not-title.md). {#ROLE_NOT_TITLE}
- **Put only what runs by default in the root `scripts/`.** An optional part lives with its owner: a personal one in the user's working style, a repo-wide one in `extensions/<name>/`, and one the pack ships in `pack/extensions/<name>/`. Story: [default-checks-stay-apart](learnings/default-checks-stay-apart.md). {#DEFAULT_CHECKS_APART}

## Design

- **Scripts do the mechanics, agents do the judgement.** When designing a skill, subagent or pipeline, split the steps first. Propose a script for every mechanical one. Locks, `git diff`, affected pages, the index, log entries, commits and pattern checks are scripts. Agents run where meaning matters: facts from sources, pages, contradictions, redaction and summaries. {#SCRIPTS_DO_MECHANICS}

## Plans

- When asked for a plan, write it as a file in `workshop/plans/`. {#PLAN_AS_FILE}

## CLAUDE.md

- Never write instructions in any `CLAUDE.md`. It only points to the `AGENTS.md` next to it. {#CLAUDE_MD_POINTS}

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
- **Your role, name and time zone live in `.agents/profile.local.env`,** which Git ignores. A prompt hook asks for each while it is missing. Pasted chat times follow the pasting machine's zone. To change one, run `node scripts/profile.mjs set <KEY> <value>`. The guard refuses a commit that names your `USER_NAME`. Story: [private-profile](learnings/private-profile.md). {#PRIVATE_PROFILE}
- **The same prompt hook turns on the guard** in a clone where it is off. Without an agent, run `node scripts/guard.mjs install` once per clone.

## Repo rules

These hold whatever working style a user picks. They protect the records and the decisions.

- **No memory outside the repo.** Never save to Claude's auto-memory (`~/.claude/.../memory/`). A rule, preference or fact goes in this repo (`AGENTS.md`, `workshop/decisions.md`, a guide or the wiki), where the user can see it and check it. {#NO_OUTSIDE_MEMORY}
- **Correction loop: when the user corrects me, run all four steps, whatever step they start at.** A correction comes from the user. My own slip-ups, tasks and questions are not corrections, so the loop does not run and no four lines appear. A correction can arrive at step 1, 2, 3 or 4. Once it starts, continue to the end without being told the next step. Story: [when-a-rule-needs-a-script](learnings/when-a-rule-needs-a-script.md). {#CORRECTION_LOOP}
  1. **Judge.** Is it new, or a repeat of a rule? Name the rule.
  2. **Fix.** Correct what was pointed at, and look for the same fault elsewhere.
  3. **Enforce.** A repeat means the prose rule did not hold: propose a check (script, lint rule or hook) and say what it looks at. A new one: write the rule where it belongs.
  4. **Record.** A decision goes in the decision file the repo's `AGENTS.md` names. A follow-up goes in its status file.
  - End the reply with one line per step: done, or not needed and why.
- **Check before you claim.** Before I state a fact from outside data, the wiki, fetched sources, a chat thread or the code, I run the "proof" step on myself: I read the source this turn and quote file and line. If I did not read it, I write "not checked", "I infer" or "not shown". Story: [check-before-you-claim](learnings/check-before-you-claim.md). {#CHECK_BEFORE_CLAIM}
  - **Run it for:** a fact the user will act or decide on, a fact about what a page, source or file holds, a correction of an earlier claim, an answer to "what does X say".
  - **Also run it for:** git state (pushed, PR open, branch), a claim taken from a summary or snapshot about what the user ruled, and a proposal of a new name, command or mechanism (search for an existing one and cite file and line).
  - **A script's behaviour:** before describing what a script does, run it on a small example and show the real output. If it is not safe to run, read its code and say it was not run.
  - **Skip it for:** my recommendation or opinion, something the user said that I can quote from this conversation, a source already quoted this turn, process talk (next step, my own work status).
  - **Comparing sources:** give the outside party's API doc, the test page and the project's own code on separate lines, each named. Never merge them into one claim.
  - **Cost:** one quote line per fact, never one per sentence.

## Records

- **Start a session by reading `workshop/status.md` and the Topics line at the top of `workshop/decisions.md`.** Read a topic's table before work in it, before you record a decision, and when a correction arrives. Read both again after a compaction. Story: [session-start-read](learnings/session-start-read.md). {#SESSION_START_READ}
- **Update both in the turn that changes them.** Work changes: update `workshop/status.md`. The user decides: add a row to `workshop/decisions.md` and say which row. Before a proposal or a new row, search `workshop/decisions.md` for it, rejected rows included: if a row covers it, name that row, and edit it instead of adding another. Edit or remove a row, never add an "Amended" note, and date the row by its last change. When a check flags a record line, cut what it flags and never reword around it. Story: [update-records](learnings/update-records.md). {#UPDATE_RECORDS}
- **Where a plan line goes.** Still true after the work merges? **Yes:** `workshop/decisions.md`. **No:** `status.md`. Read the file's header first. {#PLAN_LINE_PLACE}
- **No counts in `status.md` or any plan.** Link to the list instead. Story: [no-counts](learnings/no-counts.md). {#NO_COUNTS}
- **Commit in groups by purpose.** One purpose per commit, never one per file. Stage files by name. Story: [commit-by-purpose](learnings/commit-by-purpose.md). {#COMMIT_BY_PURPOSE}
- **Before a decision, name its level:** the workshop (this repo) or the pack (every wiki). A workshop choice reaches the pack only as a default a user can turn off, and only after the user says so. Story: [name-the-level](learnings/name-the-level.md). {#NAME_THE_LEVEL}
- **Every rule has one name.** A rule with a check is named by the code its check prints. A rule with no check gets a name as a tag at the end of its line, such as `{#RULE_NAME}`. Story: [rule-names](learnings/rule-names.md). {#RULE_ID_TAG}
- **Never commit on `main`.** Work on a branch. Work reaches `main` by a small pull request that its author never merges. Rebase on `origin/main` before work. Story: [no-commits-on-main](learnings/no-commits-on-main.md).
- **Switch branch by this formula, and never without telling the user.** {#BRANCH_SWITCH_ASK}
  - **On `main` with a task:** switch to a new branch. No notice needed.
  - **The user tells you to switch:** switch.
  - **Any other case, including any branch that is not `main`:** say the branch and why in the reply, then switch. Silence from the user counts as yes.
  - A record update or a trim of the open PR's work is not a reason to switch: it stays on the PR's branch.
  - The `PreToolUse` hook `scripts/hooks/branch-switch.mjs` asks the user to approve each switch.
- **`status.md` has no Now section.** Open work goes in the Next table with an owner. Work with a ticket stays on the ticket. Story: [no-now-section](learnings/no-now-section.md). {#NO_NOW_SECTION}
- **`status.md` holds no git state.** Unpushed commits, open pull requests and what a PR description still says show in git and on the host: they are not rows. {#NO_GIT_STATE_ROWS}
- **Instruction and record files name a person by role, or say "the user".** Name a person only when a people file resolves the name, with their role from `USER_TYPE`. Story: [role-not-title](learnings/role-not-title.md). {#ROLE_NOT_TITLE}
- **Put only what runs by default in the root `scripts/`.** An optional part lives with its owner: a personal one in the user's working style, a repo-wide one in `extensions/<name>/`, and one the pack ships in `pack/extensions/<name>/`. Story: [default-checks-stay-apart](learnings/default-checks-stay-apart.md). {#DEFAULT_CHECKS_APART}

## Design

- **Scripts do the mechanics, agents do the judgement.** When designing a skill, subagent or pipeline, split the steps first. Propose a script for every mechanical one. Locks, `git diff`, affected pages, the index, log entries, commits and pattern checks are scripts. Agents run where meaning matters: facts from sources, pages, contradictions, redaction and summaries. {#SCRIPTS_DO_MECHANICS}

## Plans

- When asked for a plan, write it as a file in `workshop/plans/`. {#PLAN_AS_FILE}

## CLAUDE.md

- Never write instructions in any `CLAUDE.md`. It only points to the `AGENTS.md` next to it. {#CLAUDE_MD_POINTS}

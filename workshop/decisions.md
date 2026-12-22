# Decisions

Decisions about how the starter pack is built and how this workshop works. A record, grouped by topic, newest first within each topic. The workshop rules are in [AGENTS.md](../AGENTS.md) and the working style in [working-styles/default/AGENTS.md](../working-styles/default/AGENTS.md): a row never repeats one. Open work is in [status.md](status.md).

Rows from the earlier `restructure` branch return with the part they belong to.

Topics: [Direction](#direction), [Learnings](#learnings), [Checks](#checks)
Read a topic's table before work in that topic.

## Direction

| Date | Decision |
|---|---|
| 2026-12-22 | Rejected: plugin install machinery, with versioned installs and override files. Reason: it costs a lot to build before there are users, and an agent can tailor a rule from its story. |
| 2026-12-22 | Rejected: a concept doc alone, like Karpathy's LLM wiki write-up, in place of a template. Reason: prose sets pages up wrongly, and the failures phase 5 found are not in the concept. |
| 2026-12-22 | The working style holds how agents talk and work. No outside memory, the correction loop and check before you claim are repo rules in the workshop `AGENTS.md`. Closed stays closed, no checkpoint gate, yes means the suggestion and the compaction handoff stay in the style. |
| 2026-12-21 | The pack's goal: a starting point for a team's client-project wiki where every fact is traceable to its source and safe to share. A part stays in the pack only if it serves the team, the source trail or safety. Reason: phase 5 built rules from one source kind into the pack. |
| 2026-12-21 | `main` is rebuilt one part per small pull request. `initial-pack` stays local and is never pushed. `restructure` and `phase-5-tests` are parts bins. Reason: one large PR was hard to trace, and `initial-pack`'s history holds client content. |
| 2026-12-19 | Committed files never name a client. The client test bed is "the benchmark wiki". The pre-commit guard blocks any word from the private, git-ignored `.agents/blocklist.local.txt`. Reason: the repo is public. |
| 2026-12-19 | The repo root is the workshop for building the pack. Only `working-styles/default/` is committed. A user's own working style in `working-styles/<user>/` is git-ignored, and no committed folder or file is named for a person. Reason: the repo is public. |

## Learnings

| Date | Decision |
|---|---|
| 2026-12-22 | Workshop level: `decisions.md` becomes an index of the stories in `learnings/`, and a script checks that each `AGENTS.md` rule's summary matches its story's summary. Reason: a rule sits in three places and drifts. |
| 2026-12-22 | Rejected for a learning: a status field and links to run notes. Reason: a wiki team's agent needs neither. The story is the evidence, and `decisions.md` tracks what is built in. |
| 2026-12-22 | Each `AGENTS.md` rule keeps its full instruction and links to its story in `learnings/`. Its reason moves to the story, which opens with a short summary. Reason: an agent follows what it loads and rarely follows a link, so the instruction stays loaded. |
| 2026-12-21 | Learnings live in the starter repo's root `learnings/`, not in the pack. Reason: a wiki uses only a few of them, and shipping all of them fills the pack with unwanted documents. |
| 2026-12-22 | Every decision row has a story: why the row exists, told so a reader with no background can follow it. A story names nothing that goes stale: a branch, commit, row, a tool's plan or a date used as a pointer. A date that is part of what happened stays. Reason: a one-line reason or a run name means nothing to a new reader. |

## Checks

| Date | Decision |
|---|---|
| 2026-12-22 | Workshop level: changes stay off `main` until reviewed, and a script checks it whether or not the host protects `main`. Reason: a working branch must not land on `main` before the work is solid. |
| 2026-12-22 | Optional parts live by owner. A personal one, such as a hook for how one user works, lives in `working-styles/<user>/` and is turned on in that user's git-ignored settings. A repo one, such as a process check, lives in `extensions/<name>/` with its tests. Reason: `scripts/` stays default-only. |
| 2026-12-22 | The root `scripts/` holds only what runs by default: the guard, the prompt hook and their helpers. Anything optional lives elsewhere. Reason: a user can drop the working style or an option without breaking the default checks. |
| 2026-12-21 | The prompt hook `profile-check.mjs` turns on the guard in a clone where it is off, by setting `core.hooksPath`. Reason: Git never runs a repo's committed hooks by itself, and nobody remembers `guard.mjs install`. |
| 2026-12-22 | The profile asks `USER_TYPE` (the user's role) and `USER_NAME`, and the prompt hook asks each while it is missing. Each later part adds the key it needs. Reason: the guard blocks the name only if the profile holds it, and records name a person by role. |
| 2026-12-20 | The workshop guard refuses a staged file whose path or text holds the profile's `USER_NAME`, like a blocklist word. Reason: the workshop is public. |
| 2026-12-19 | A behaviour that keeps going wrong becomes a check that refuses. A check the agent reports on itself becomes one a script runs, and key checks also run in the git pre-commit hook. |

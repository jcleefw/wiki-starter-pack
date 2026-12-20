---
name: session-analysis
description: "Measure token usage of Claude Code sessions, or analyse what happened in them (corrections, rule breaks, failure patterns). Use when the user asks for token usage per session or sub-agent, or to analyse past conversations. It reads local transcripts and keeps its results outside the repo."
---

# Session analysis

Tools are in this folder. Read `README.md` here for details.

## Modes

| User asks | Do |
|---|---|
| Token usage, cost per session or sub-agent | **tokens** |
| What went wrong, corrections, failure patterns | **analyze** |

## tokens

1. The project folder is the current directory's. Leave it out, or name it from `ls ~/.claude/projects/` (the path with `/` and `.` replaced by `-`).
2. Run:
   ```sh
   python3 -I <this folder>/token_usage.py [<project_folder> [<session_id> ...]] --md [--agents]
   ```
3. Show the table. Do not write it into a shared repo file.
4. The numbers are exact `message.usage`, counted once per message. Cache reads are repeated context, so compare `in+out` and cache writes first.

## analyze

0. **Find the private folder.** The index and the snapshots live in one private folder, never in a shared repo.
   - Use `$SESSION_ANALYSIS_HOME` if it is set. Otherwise use `~/.claude/session-analysis/` and create it.
   - If the user says they keep their history elsewhere, ask once for that path and use it. Do not guess a path.
   - `session-index.md` and `snapshots/` go inside it. A missing index is a first run: every session counts as new.
   - Below, `<home>` means this folder.
0b. **Find the new sessions from the index. Never from file dates.** "Since the last snapshot" is only what the index says.
   ```sh
   python3 -I <this folder>/list_sessions.py [<project_folder>] --index <home>/session-index.md
   ```
   - Leave out `<project_folder>` to use the current directory's project.
   - The output lists sessions absent from the index. Show it with date and first user line.
   - Recommend which sessions to ingest, with one reason each. Mark the rest `skipped` in the same turn. The user overrides by session ID.
   - The output also lists skipped sessions that grew after their skip date. Include them in the recommendation.
   - Never reopen a `skipped` session unless the user gives its ID.
   - Set `ingested` and the snapshot link when the snapshot is saved.
1. Export the sessions:
   ```sh
   python3 -I <this folder>/export_sessions.py <out_dir> <session>.jsonl ...
   ```
   - Put `<out_dir>` in the session scratchpad. Exports are not redacted: never commit them.
2. Copy `brief-template.md`, fill in Context and Input, and give it with the exports to analyzer agents. Split the work by model (see `README.md`, "Model split"):
   - **Sonnet:** timeline, action audit, cost vs accuracy. This is extraction from text.
   - **Opus:** corrections, new vs repeat, failure patterns, rule candidates, enforcement. This is judgement.
   - Split a large export (over about 150 KB) so one agent reads one session. Each agent writes its result to a file in the scratchpad.
3. **Review the improvements against past decisions before you show them.** For each ranked improvement:
   - Read the repo's decision record (the topics for checks, enforcement and working style) and quote the row that supports or blocks it.
   - Drop or merge one a past row already rejected. Say which row.
   - Forecast the user's answer (yes, no, wait) and why, and put the forecast next to your recommendation.
   - After the user answers, say how the forecast did and why it missed.
4. **Log the rule breaks.** For each break of a rule ID the analysis found, run `node scripts/violations.mjs add <RULE_ID>` from the wiki root. Only the script's log counts, never the agent's own report.
5. Save the result as a snapshot in `<home>/snapshots/`, with the front matter from the template.

## Never

- Commit exports or snapshots to a shared repo.
- Send exports to an outside LLM without redaction.
- Copy a path from `<home>` into a file of the wiki.

# Session analysis

Turn Claude Code conversations into evidence for working-style learnings.

## Parts

| File | Job |
|---|---|
| `export_sessions.py` | Converts session transcripts (`.jsonl`) to clean markdown |
| `list_sessions.py` | Lists sessions of a project with start time and first user line. With `--index <session-index.md>` it lists only the ones the index does not hold. Run it first in every analysis |
| `token_usage.py` | Exact token usage per session and per sub-agent, as ledger rows |
| `brief-template.md` | The analysis task. Fill in context and input, hand it to an analyzer with the exports |

## Why

- A transcript is long and holds tool noise. The analysis needs only what was said.
- Transcripts expire. Claude Code deletes old ones after its retention period (`cleanupPeriodDays`).
- The result is a snapshot in the private analysis folder. Once its findings are distilled, the conversation is not needed.

## Find the transcripts

```sh
ls ~/.claude/projects/<project-folder>/*.jsonl
```

- File name = session ID.
- `<project-folder>` is the project path with `/` replaced by `-`.

## Export

```sh
python3 -I export_sessions.py <out_dir> <file.jsonl> [<file.jsonl> ...]
```

- One `<session-id>.md` per input, in `<out_dir>`.
- Each starts with the session ID, source file, start, end and turn count.
- Each turn is `## User (time)` or `## Assistant (time)`.

## What is kept and dropped

| Kept | Dropped |
|---|---|
| User text | Tool results |
| Assistant text | Thinking |
| One line per tool call: name plus up to 2 short fields | Sub-agent threads (sidechains) |
| | `<system-reminder>` and other injected blocks |
| | Meta records |

- An analysis from the export alone must say "not shown" for anything in a tool result.

## Model split

First used in analysis 2 (2026-11-28).

| Part of the task | Model | Why |
|---|---|---|
| Token table, export, ledger | None (scripts) | Mechanical |
| Timeline, action audit, cost vs accuracy | Sonnet | Extraction from text. Cheaper |
| Corrections, new vs repeat, failure patterns, rule candidates, enforcement | Opus | A missed repeat hides a prose rule that did not hold. It needs the earlier snapshot and the repo rules held together |

- Run one agent per session for a large export. Run one agent for the small ones together.
- The main thread merges the result files into one snapshot. It does not judge.
- Subagent token use is in the completion notices. Note it in the snapshot.
- Not shown: whether Sonnet alone would find as many corrections as Opus.

## Finding corrections

Learned in analysis 2 (2026-11-28). The keyword script was not built. Its test failed.

| Method | Found, large session (43 corrections) |
|---|---|
| Brief keywords: no, don't, stop, I've stated, again | 17 |
| Wider list (why, not, wrong, missed, confus*, and more) | 31, about 1 in 3 hits false |
| Wider list plus agent admissions ("You're right", "was wrong") in the next turn | about 36 |
| Small sessions, brief keywords | 0 of 8 |

- Keywords alone miss most corrections. They hit pasted test prompts and quoted text.
- Strip `<ide_selection>`, `<ide_opened_file>`, compaction summaries and task notifications first. Otherwise the list floods.
- Pick by position instead:
  - a user turn after an assistant reply,
  - not the first turn of a session,
  - under about 300 characters, or a pasted prompt that replaces a running task.
- Send every picked turn, with the assistant message before it, to an agent that judges it.
- Some corrections are a changed word in a new prompt. Diff consecutive first-turn prompts that share a title.

## Warning

- Exports are not redacted. They can hold names, emails, phone numbers and URLs.
- Keep them out of any shared repo.
- Redact before sending them to an outside LLM.
- The private analysis folder is not shared, so a snapshot may stay there as is.

## Token usage

- `export_sessions.py` does not read token usage. `token_usage.py` does.
- It reads exact `message.usage` from the `.jsonl`, counted once per message id (a message is written once per content block).
- Sub-agent threads (`<session>/subagents/*.jsonl`) are totalled apart from the main thread.

```sh
python3 -I token_usage.py <project_folder> [<session_id> ...] [--md] [--agents]
```

- `--md` prints ledger rows. `--agents` adds one line per sub-agent.
- Run it before the transcripts expire and paste the rows into the project's ledger.
- Cache reads are repeated context. A long session has a huge read total, so compare `in+out` and cache writes first.

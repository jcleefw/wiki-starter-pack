# Brief: analyze agent sessions

Fill in Context and Input. Keep Task and Output rules as they are.

## Context

- Project: <what it is, in two lines>
- Pipeline or setup: <what the agents do>
- Key turning points before the sessions: <dates and what changed>
- The human: <role, how they steer>

## Input

Sessions exported as markdown with `export_sessions.py` (user and assistant text, plus one-line tool-call summaries).

| Session | Dates | Turns |
|---|---|---|
| `<id>` | `<from> to <to>` | `<n>` |

- Format: `## User (time)` and `## Assistant (time)` headings. Tool calls appear as `- Tool: <name> — <short input>`.
- Not included: tool results, thinking, sub-agent threads.
- Note any session that starts before a change of approach.

## Task

Find out what to improve in how the agent works. Faults and corrections are evidence for improvements. They are not the result. Gaps the agent missed (an unrecorded decision, a missing rule) are one input among several.

1. **Timeline.** List the key decisions and direction changes, each with a date.
2. **Corrections.** Find every place the user corrected or redirected the agent. Say what the agent did, what the user wanted, and the cause.
3. **Failure patterns.** Group repeated problems, for example reading too much, repeating facts, writing a diary instead of a state, cost overruns.
4. **Action audit.** List actions that changed something outside the repo (connected tools, chat messages, `gh`, pushes). For each, say whether the user approved it first.
5. **Rule candidates.** Suggest rules that would have prevented each failure.
6. **Audit examples.** Pick 10–20 turns that make good labelled examples of a bad step, with the expected behaviour.
7. **Decision audit.** List every decision the user made in the session (a choice, with a reason). For each, say whether the repo's decision record (`decisions.md` or its equivalent) holds it, quoting the row. A decision not recorded is a finding. Say "not shown" when the export lacks the evidence.
8. **Loop audit.** For each correction, say whether the agent ran all four steps afterwards: judge (new or repeat), fix, enforce (a check proposed for a repeat, a rule written for a new one), record (decision or follow-up). A skipped step is a finding, whatever step the user started at.
9. **Improvements.** Rank what to change in the setup, most valuable first. One row each: the change (rule, script, hook, template, skill or agent prompt), the failures it prevents (finding ids), whether it already exists or was proposed in an earlier analysis and not built, and the cost to build. Then read the repo's decision record (topic tables for checks, enforcement and working style) and add two columns: the past decision row that supports or blocks it (quote it), and a forecast of the user's answer (yes, no, wait) with the reason. Drop or merge a change that a past row already rejected, and say which row. Merge repeats across findings into one row. This is the main result: lead the summary with it.

10. **Repair count.** For each session, count the user turns that run `/what-are-you-suggesting` or ask what a term means ("what is X", "what does X mean"). Report the numbers. They show whether the Terms rule in the repo works.

## Output rules

- One row per finding: session, timestamp, short quote, category, severity (low, medium, high).
- Quote the transcript. Do not guess what is not in the text.
- Before calling a row, file or queue item lost or missing, search the repo's git history for its removal (`git log -S`). A row the user removed by hand is closed, not lost.
- Say "not shown" when the export lacks the evidence, for example a tool result.
- Check each quote against the export before it goes in the snapshot. If you did not, say so at the top of the snapshot ("quotes not spot-checked").
- Report tokens as tokens. Do not call them cost or money unless a price table is in the input. Say "not shown" for money.
- Take token numbers from the token script or the completion notices. Do not estimate them.
- Keep bullets short. Tables for lists of findings.
- Start the result with the snapshot front matter (see below).

## Snapshot front matter

```yaml
---
type: session-analysis
sources: [<session ids>]
source_period: <from> to <to>
created: <date>
status: open            # open | distilled | superseded
distilled_into: []      # links to the learnings and decisions made from it
---
```

## Before you send this to an outside LLM

- The exports are not redacted. They may hold names, emails and client details.
- Redact first. Not needed while the exports stay in the private analysis folder.

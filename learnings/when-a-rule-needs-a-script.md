---
title: When a written rule needs a script
topic: Checks
stage: decided
tags: [rules, scripts, hooks, corrections]
rule: CORRECTION_LOOP
summary: A mistake that repeats shows that the written rule did not hold. Add a script when it can spot the mistake reliably, and keep the written rule when it cannot.
---

# When a written rule needs a script

**Summary.** An AI agent follows written rules, but it can skip one without noticing. When the user corrects the same mistake twice, writing the rule again rarely helps, so the next step is to look for a script that catches the mistake. A script is not always better. It works when the mistake has a clear sign, such as a command or a missing file. When the mistake is one of judgement, a script misses many cases and interrupts good work. So a repeat starts the search for a script, and a test on past cases decides whether to build it.

## The sources

| Term | Meaning |
|---|---|
| Written rule | A line in the instruction file that an agent reads at the start of its work |
| Hook | A script that the agent's software runs by itself at a fixed moment, such as the start of a session or before a command |
| Correction loop | The four steps an agent runs when the user corrects it: judge, fix, enforce and record. The enforce step asks for a check when the mistake is a repeat. |

## Cases

- **The script replaced the agent's memory.** A rule told agents to read the status file at the start of each session. Agents often skipped it. A hook now loads the file at the start, so nothing depends on the agent remembering.
- **The script came with the rule.** An agent moved its work to another Git branch without telling the user. A rule and a hook were added together, and the hook asks the user before each switch. This does not show that the rule alone would have failed.
- **The script was worse than the rule.** Agents asked the user to decide something before they had read the files that held the answer. A hook was proposed that refused such a question when the agent had opened no file. Tried on past conversations, it caught 5 of 11 known misses and would have interrupted 222 of 579 replies. Most misses came from reading too little or the wrong file, which the hook could not see. It was not built.

## What we tried

- A written rule alone: often skipped in the first case.
- A hook that does the step for the agent, or asks the user first.
- A replay of a proposed hook on past conversations before building it, which stopped the third one.

## Why

A written rule depends on the agent noticing that it applies. A script runs every time, but it sees only what it can match. "Was this file loaded?" has a yes or no answer. "Did the agent read enough?" does not.

## What to do

1. On the first correction, write the rule.
2. On a repeat, ask what a script could look at. Prefer a script that does the step over one that complains about it.
3. Try the script on past cases. Count what it catches and how often it interrupts good work.
4. Build it when it catches most cases and rarely interrupts. Otherwise keep the written rule, and record why the script was rejected.

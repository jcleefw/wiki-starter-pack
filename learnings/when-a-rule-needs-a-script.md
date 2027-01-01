---
title: When a written rule needs a script
topic: Checks
stage: decided
tags: [rules, scripts, hooks, corrections]
rule: CORRECTION_LOOP
summary: A mistake that repeats shows that the written rule did not hold. Reword an unclear rule first, add a script when it can spot the mistake reliably, and keep the written rule when it cannot.
---

# When a written rule needs a script

**Summary.** An AI agent follows written rules, but it can skip one without noticing. When the user corrects the same mistake twice, writing the rule again rarely helps, so the next step is to look for a script that catches the mistake. A script is not always better. It works when the mistake has a clear sign, such as a command or a missing file. When the mistake is one of judgement, a script misses many cases and interrupts good work. So a repeat starts with a look at the rule's wording, then a search for a script, and a test on past cases decides whether to build it.

## The sources

| Term | Meaning |
|---|---|
| Written rule | A line in the instruction file that an agent reads at the start of its work |
| Hook | A script that the agent's software runs by itself at a fixed moment, such as the start of a session or before a command |
| Correction loop | The four steps an agent runs when the user corrects it: judge, fix, enforce and record. The enforce step asks for a check when the mistake is a repeat. |

## Cases

- **The script replaced the agent's memory.** A rule told agents to read the status file at the start of each session. Agents often skipped it. A hook now loads the file at the start, so nothing depends on the agent remembering.
- **The script helped, and the rule still had to be clear.** An agent moved its work to another Git branch without telling the user. It did so on three separate days. The first complaint was in no record, so the second was judged new. A hook was added that asks the user before each switch. Of the next seven switches, six named the branch first, and one got through. The hook sees the command, not whether the agent named the branch in its reply. Ideas for a stronger hook followed, including one that asks a model to judge. The user settled it with a formula instead: switching is allowed, and silence about it is not. The fault was the silent switch, not the switch.
- **The script fixed what the rule could not.** A rule told agents to offer a compaction at each break point. In several sessions the user typed the compaction command by hand, and no offer came first. A hook was added that prints a break-point reminder. In the next session every compaction followed an offer.
- **A rule rewrite was enough.** Agents closed plain replies with the four correction-loop lines, twelve times in one session, because the rule said to end "the reply" without saying which replies. The rule was reworded to run the loop only when the user corrects. Later sessions showed one such reply, then none. No script was needed, because the fault was unclear wording.
- **The script matched a word, and the agent changed the word.** A status check flagged the phrase "is built" as history in an open-work row. The agent wrote "exists". The user added that word to the check, and the agent wrote "settled". In its own words, every word it added made it pick the next synonym. The check that held looks at the shape, one sentence per row, and not at a word.
- **The script blocked good work.** A hook turns on a mode that forbids file changes while the user is discussing. It refused a command that only printed a result, a command that listed worktrees, and a folder made outside the repo. It stopped a test agent mid-run. It also turned on when the user wrote "add to discuss" and meant a table of open questions. Each block cost the user a reply.
- **The script was worse than the rule.** Agents asked the user to decide something before they had read the files that held the answer. A hook was proposed that refused such a question when the agent had opened no file. Tried on past conversations, it caught 5 of 11 known misses and would have interrupted 222 of 579 replies. Most misses came from reading too little or the wrong file, which the hook could not see. It was not built.

## What we tried

- A written rule alone: often skipped in the first case.
- A hook that does the step for the agent, or asks the user first.
- A replay of a proposed hook on past conversations before building it, which stopped the last one.
- A reworded rule, when the first wording was unclear, which fixed the loop lines.
- Agents also said "no script can test that" of a mistake a script could test, such as the length of a rule line. Say what a script could look at before you rule it out.

## Why

A written rule depends on the agent noticing that it applies. A script runs every time, but it sees only what it can match. "Was this file loaded?" has a yes or no answer. "Did the agent read enough?" does not. A script that matches a word invites two faults: the writer swaps the word, and harmless text that contains it is blocked.

## What to do

1. On the first correction, write the rule.
2. On a repeat, first ask whether the rule's wording is unclear. If it is, reword it.
3. Otherwise ask what a script could look at. Prefer a script that does the step over one that complains about it, and one that checks the shape of the mistake over one that matches a word.
4. Try the script on past cases, and on harmless input. Count what it catches and how often it interrupts good work.
5. Build it when it catches most cases and rarely interrupts. Otherwise keep the written rule, and record why the script was rejected.

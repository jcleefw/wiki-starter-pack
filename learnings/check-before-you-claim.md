---
title: Check before you claim
topic: Checks
stage: decided
tags: [claims, sources, scripts, proof]
rule: CHECK_BEFORE_CLAIM
summary: Before stating a fact about data, a file or a script, read or run the source in the same turn and quote it. Otherwise say it was not checked.
---

# Check before you claim

**Summary.** An AI agent states facts about files, scripts and sources in the same confident voice whether it just read them or remembers them. The user acts on those facts. So before a fact the user will act on, the agent reads the source in that turn and quotes the line. If it did not read it, it says "not checked" or "I infer". The cost is one quote per fact. The cost of skipping it is work built on a wrong claim.

## The sources

| Term | Meaning |
|---|---|
| Claim | A statement of fact about a file, a script, a source or the state of the repo |
| Pass 1 | The first step of redaction: a script that removes contact details by pattern, before an agent reads the text |
| Compaction | The point where a long conversation is replaced by a short summary, which keeps only part of it |

## Cases

- **A script described from memory.** The agent said pass 1 removes every email address. It built a configuration list, tests and a decision row on that. The day before, it had told the user the opposite, and that was right: role mailboxes such as `support@` are kept. A compaction summary in between had dropped that fact. The agent never ran the script. Its own words afterwards: it described the script from memory instead of reading the line.
- **A search of one folder.** The user asked what the notes said about dates. The agent searched one folder, found nothing and answered "no content today". The plan and the old branches held six findings on dates. The user had to point to them twice.
- **One example taken for the standard.** The agent said a published standard for organizing knowledge fixes the body sections of a page. One team's build of that standard had chosen them. The user asked whether the sections were not a matter of taste. The agent corrected the body sections and left the same fault in the front matter, and the user had to ask again.
- **A score read as something else.** The agent said one page style "scored more accurate". The scores measured how scattered a fact was and how many pages a reader opens. Nothing measured accuracy. The agent had taken the word from the user's question without checking the measure.
- **A rerun that found less, reported as a pass.** A test run removed 8 serial numbers from a page where the runs before and after removed 9. The user heard "removed all 8". The miss then served as proof that a fix worked, and a watch row was closed on it.

## What we tried

- A written rule to read the source before a claim, and to quote the file and line.
- A habit of running a script on a small example before describing it, and of copying example output from a run and never writing it by hand.
- A hook that refuses a decision reply when the agent opened no file that turn. Replayed on past conversations it missed more than half the known cases and interrupted many good replies, so it was not built. Story: [when-a-rule-needs-a-script](when-a-rule-needs-a-script.md).

## Why

A claim that comes from memory or from a summary sounds the same as one that comes from a read. The agent cannot feel the difference, and the user cannot see it. Claims about scripts and data are the riskiest, because they look like facts about the code and feed straight into a design. No script can see whether a claim matches its source, so the check stays a habit with a visible sign: the quoted line.

## What to do

1. Before a fact the user will act on, read the source in this turn and quote the file and line.
2. Before you describe a script, run it on a small example and show the real output. If it is not safe to run, read the code and say it was not run.
3. Search everywhere the topic could live before you say something is missing. Say where you looked and what you did not check.
4. Keep the outside party's documentation, the test page and the project's own code as separate claims. Never merge them.
5. When a fix corrects one claim, look for the same fault in the rows and places beside it.
6. Write "not checked", "I infer" or "not shown" when you did not read it. Skip this for your own recommendation, for something the user said in the conversation, and for a source you already quoted this turn.

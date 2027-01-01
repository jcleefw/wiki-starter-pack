---
title: Offer to compact at a break point
topic: Checks
stage: decided
tags: [compaction, context, hooks, handoff]
rule: COMPACT_AT_BREAK
summary: Offer a compaction at each break point, after the handoff is written. A hook warns by size and at a "go", because an agent cannot see how full its own conversation is.
---

# Offer to compact at a break point

**Summary.** A long conversation grows until the agent's software replaces it with a short summary. That is a compaction, and the summary keeps only part of what was said. If it happens in the middle of work, a decision or an open question can vanish. So the agent offers a compaction at a break point, after it has written what comes next into the status file. The agent cannot see how full its conversation is, so a hook prints the size and warns at fixed steps. The hook only warns. It never blocks.

## The sources

| Term | Meaning |
|---|---|
| Context size | How much of the conversation the agent holds, counted in tokens, the units a model reads |
| Compaction | The point where the conversation is replaced by a short summary |
| Break point | A moment when little is in flight: a decision round just ended, an ingest just finished, or a long run is about to start |
| Handoff | The next steps, the decisions just made and any open question, written into the status file before the compaction |
| Hook | A script that the agent's software runs by itself at a fixed moment, here each time the user sends a message |

## Cases

- **The rule alone produced no offers.** The rule told agents to offer a compaction at each break point and not to wait for a warning. In several sessions the user typed the compaction command by hand, or asked "ready for compact?", and no offer came first. In one session there were five compactions or requests for one, and none came with an offer. The handoff itself was good each time it was made.
- **The hook produced the offers.** The hook prints the context size on every message, warns at a first size and again at each step, and never blocks. In the next long session, every one of four compactions followed an offer.
- **A gap at a run with subagents.** A break point the hook cannot see is a finished stage of work, because no event marks it. In the same session, two ingest runs with subagents started with no offer first. Nobody corrected it.
- **A "go" that did not lead to an offer.** A message that starts with "go" makes the hook print a break-point line. In three earlier cases the user's compaction did not follow a "go", so the line could not have helped them.
- **How often a warning is ignored.** Not recorded. The hook logs a warning as ignored when the next replies never mention compacting, and marks a third ignored warning for the audit. It changes nothing in the session.

## What we tried

- A written rule with three break points and a fixed line to say: "Safe to compact now."
- A hook that prints the size, warns by step and says what to do at a "go".
- A limit on what the hook claims. It checks two of the four conditions for "safe": no uncommitted changes, and no uncommitted edit to the status file. The agent judges the other two: no question waiting, and no decision unrecorded.

## Why

An agent cannot feel its conversation filling up, so "offer before it is too late" depends on something the agent cannot see. A script can read the size. It cannot tell a good moment from a bad one, so it warns and leaves the judgement to the agent. The size also comes from a transcript format that the tool does not document, so on any failure the hook prints nothing and never stops work.

## What to do

1. At a break point, write the handoff into the status file first: the checklist in order, the decisions just made and any open question.
2. Record decisions in the decisions file and commit.
3. Say that it is safe to compact, and what the user says afterwards to continue.
4. When the hook warns about the size, wrap up the current work and say whether it is safe. Safe means no uncommitted changes, no uncommitted status edit, no question waiting and no decision unrecorded.
5. Never compact between a fetch and its ingest.
6. After a compaction, read the records again. Story: [session-start-read](session-start-read.md).

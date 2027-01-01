---
title: Read the records at the start of a session
topic: Direction
stage: decided
tags: [records, session, decisions, status]
rule: SESSION_START_READ
summary: Read the status file and the decisions file's topic line first, and again after a compaction. The summary is not a record.
---

# Read the records at the start of a session

**Summary.** Start every session by reading the status file and the Topics line at the top of the decisions file. Read a topic's table before work in that topic, before recording a decision, and when the user corrects you. After a compaction, read them again. A compaction is what happens when a long conversation grows too big: the agent's software replaces the conversation with a short summary. The summary is not a record.

## The sources

- **The status file:** where the work stands and what is left.
- **The decisions file:** the choices made, with reasons, grouped by topic and newest first. A line at the top, the Topics line, lists the topics so the agent can pick the one it needs.
- **The compaction summary:** a short copy of the earlier conversation. It keeps only part of what was said.

## Cases

- **A rule that was often skipped.** The rule alone did not make agents read the files at the start. A hook now loads the status file and the Topics line at the start of a session and after a compaction, so the reading no longer depends on the agent remembering it.

## What we tried

- Read the status file and the Topics line first, so the agent knows where the work stands and which topics exist.
- Read a topic's table only when the work touches that topic, so the agent does not load every row.
- Read a topic's table again before recording a decision and when a correction arrives, so the new row fits the old ones.

## Why

The records hold what the user decided and what is left. A summary of a conversation keeps only part of it. An agent that works from the summary may act on a choice the records no longer hold, or repeat one the user closed.

## What to do

1. Read the status file and the Topics line at the start of every session, including one that follows a compaction.
2. Read the table of each topic before work in that topic.
3. Read the table again before you record a decision, and when a correction arrives.
4. When the summary and a record differ, follow the record.
5. Expect the hook to load the status file and the Topics line for you. Read a topic's table yourself.

---
title: The decisions file grows past easy tracing
topic: Learnings
stage: watching
tags: [decisions, records, levels]
rule: none
summary: One decisions file holds workshop and pack decisions in a few topics, and it gets harder to trace as it grows.
---

# The decisions file grows past easy tracing

**Summary.** The decisions file holds decisions for two levels, the workshop and the pack, in a few topics. As rows are added, it gets harder to see which level a row belongs to and to find a row within its topic. A split into sections will be needed, by level and by smaller topics. The file stays as it is for now.

## The sources

- The decisions file: one record, grouped by topic, newest first within each topic.
- The two levels: workshop decisions about how the pack is built, and pack decisions about what every wiki gets.
- The decision rows, each with its date and, when it has one, a link to its story.

## Cases

- **Two levels in one table.** A topic table holds workshop rows and pack rows together. Only the words at the start of some rows, such as "Pack level" or "Workshop level", tell them apart. A row without those words gives no sign.
- **A topic that keeps growing.** The topic about direction takes rows of many kinds: the pack's goal, how the work is split, roles, what a maintainer may change. Every new decision about the pack lands there. Not recorded: a decision someone could not find, or read at the wrong level.

## What we tried

Nothing yet. The file stays as it is.

## Why

A new row goes at the top of its topic, so a topic only gets longer. A reader looking for one rule must read rows from both levels to reach it. The topics were chosen when the file was small.

## What to do

- Keep adding rows the usual way, and name the level in each row.
- Watch for the signs: a row filed in the wrong topic, a rule asked about twice, or a topic that takes long to read.
- When the action is clear, move this story to `decided`. The options so far are to split the file by level, and to cut the large topics into smaller ones.

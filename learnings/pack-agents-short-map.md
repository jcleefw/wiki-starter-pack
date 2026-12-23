---
title: Why the pack's AGENTS.md is a short map
topic: Direction
stage: decided
tags: [pack, agents, context]
rule: none
summary: The pack's AGENTS.md is a short map that every session reads in full, so it holds what a folder listing cannot tell and points to the rest.
---

# Why the pack's AGENTS.md is a short map

**Summary.** An AI agent reads its instruction file in full at the start of every session, and again after each compaction. A compaction is when a long conversation is replaced by a short summary, and the instruction file is loaded fresh. Everything in the file costs the agent's attention on every turn. So the pack's instruction file holds only what a folder listing cannot tell the agent: where things live, who may change what, and the few rules that must never be missed. Detail goes in a file the agent reads when it needs it.

## The sources

- **The pack's `AGENTS.md`:** the instruction file for agents. `CLAUDE.md` points to it, and the agent's software loads it at the start of every session.
- **The files it points to:** the decisions of each knowledge area (a part of the wiki with its own folder), and any rules or skills (reusable instructions for one kind of task) the map names.

## Cases

- **A long file loses its rules.** Not recorded as an incident. An instruction file that is read in full each session grows with every rule added, and the rules that matter get buried.
- **A rule that returns after compaction.** A summary replaces the conversation, but the instruction file loads again in full. A rule that must survive a compaction belongs there.

## What we tried

- A short map: paths, roles, the setup-change rule, the correction loop and the commit rules.
- A pointer for each rule that needs more room, so the file stays short.

## Why

Loading cost is paid every session, by every agent. A rule that needs a page of explanation costs a page every time. A pointer costs a line and is followed only when it matters.

## What to do

- Add a rule to the map only when a folder listing cannot tell it and a miss would cause harm.
- Put the rest in the knowledge area's `decisions.md` or a file the map points to.
- Never add a table that a script can print.

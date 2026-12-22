---
title: Why the pack's AGENTS.md is a short map
topic: Direction
stage: decided
tags: [pack, agents, context]
rule: none
summary: The pack's AGENTS.md is a short map that every session reads in full, so it holds what a folder listing cannot tell and points to the rest.
---

# Why the pack's AGENTS.md is a short map

**Summary.** Every session reads the pack's `AGENTS.md` in full, and it comes back after each compaction. Everything in it costs attention on every turn. So it holds only what a folder listing cannot tell an agent: where things live, who may change what and the few rules that must never be missed. Detail goes in a file the agent reads when it needs it.

## The sources

- The pack's `AGENTS.md`, loaded from `CLAUDE.md` at the start of every session.
- The files it points to: knowledge area decisions, rules, skills.

## Cases

- **A long file loses its rules.** Not recorded as an incident. An instruction file read in full each session grows with every rule added, and the rules that matter are then buried.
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

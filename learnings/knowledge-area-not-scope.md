---
title: Why "knowledge area" and not "scope"
topic: Direction
stage: decided
tags: [naming, pack, knowledge-area]
rule: none
summary: The pack calls a part of a wiki a knowledge area, because "scope" already means the scope of work in a client's sources.
---

# Why "knowledge area" and not "scope"

**Summary.** A wiki is split into parts, each with its own decisions. The pack calls such a part a knowledge area. "Scope" was the first word and it was dropped, because a client project's sources already use it for the scope of work. A page about the scope of work and a folder named for a scope would read as the same thing.

## The sources

- Client sources: proposals, statements of work and meeting notes, which say "scope" for what a project covers.
- The wiki's own structure: folders, a name file and a decisions file per part.

## Cases

- **Two meanings in one wiki.** Not recorded as an incident. The clash follows from the sources: a statement of work has a "scope" section, and so would a folder.
- **A user says "area".** The word is natural, so the pack's `AGENTS.md` does not fight it. An agent asks when it is unclear which one the user means.

## What we tried

- "Scope" for the part of a wiki. Dropped before it shipped.
- "Knowledge area". It names what the part holds and clashes with nothing in a source.

## Why

A name in a wiki's structure sits next to words from its sources. Pick a name no source is likely to use, or search and talk will mix the two.

## What to do

- Use "knowledge area" in folders, files, rules and replies.
- Do not propose "scope" again. Say why, and link this story.
- Reconsider only when a source kind never says "scope".

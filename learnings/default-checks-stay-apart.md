---
title: Default checks stay apart from optional parts
topic: Checks
stage: decided
tags: [scripts, optional-parts, working-style]
rule: DEFAULT_CHECKS_APART
summary: Only what runs by default lives in root scripts. Optional parts live by owner.
---

# Default checks stay apart from optional parts

**Summary.** What runs by default lives in one place, and nothing optional lives there. An optional part lives by its owner: a personal one in that user's working style, turned on in their own private settings, and a repo-wide one in an extension folder with its tests. Dropping an option then never breaks the default checks.

## The sources

- The checks that run for everyone: the guard, the prompt hook and their helpers.
- Optional parts: a hook for how one user works, or a process check some teams want and others do not.

## Cases

- **Defaults inside a working style.** The default checks once lived inside the working style. A user who dropped or swapped the style would have lost the checks with it.
- **Options mixed in with defaults.** Not recorded.
- **A personal hook shipped in the pack.** An earlier pack shipped a keyword hook for `discuss` and `proof`, and listed the words in the pack's config. They are a personal way of working, not a need of every wiki. They stay in the default working style, and their hook returns there as a personal option.

## What we tried

- Move the default checks out of the working style into the root scripts folder.
- Keep that folder for defaults only.
- Give each optional part an owner and a home: personal in a working style, repo-wide in an extension folder.

## Why

A check that must always run cannot depend on something a user may remove. An option can come and go only if nothing default relies on it.

## What to do

- Ask of a new script: must it run for everyone? If yes, it goes with the defaults. If not, it goes with its owner.
- Never let a default check call into an optional part.

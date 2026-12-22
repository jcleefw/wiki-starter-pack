---
title: Default checks stay apart from optional parts
topic: Checks
stage: decided
tags: [scripts, optional-parts, working-style]
rule: DEFAULT_CHECKS_APART
summary: Only what runs by default lives in root scripts. Optional parts live by owner.
---

# Default checks stay apart from optional parts

**Summary.** What runs by default for everyone lives in one folder, and nothing optional lives there. An optional part lives with its owner. A personal one goes in that user's working style and is turned on in their own private settings. A part for the whole repo goes in an extension folder with its tests. Dropping an option then never breaks the default checks.

## The sources

Words this story uses:

| Word | Meaning |
|---|---|
| Default checks | The scripts that run for everyone: the guard (checks staged files before each commit), the prompt hook (runs on each message the user sends) and their helpers |
| Root scripts folder | The `scripts/` folder at the top of the repo, where the default checks live |
| Working style | One user's folder of how agents write, ask and work. A user can swap or drop it. |
| Optional part | A hook for how one user works, or a process check that some teams want and others do not |
| Extension folder | `extensions/<name>/`, the home of an optional part that serves the whole repo |

## Cases

- **Defaults inside a working style.** The default checks once lived inside the working style. A user who dropped or swapped the style would have lost the checks with it.
- **Options mixed in with defaults.** Not recorded.
- **A personal hook shipped in the pack.** An earlier pack shipped a keyword hook and listed its words in the pack's config. The words were `discuss`, which makes the agent talk an idea through and change nothing until the user says go, and `proof`, which makes it show the evidence for a claim. They are a personal way of working, not a need of every wiki. They stay in the default working style, and the hook returns there as a personal option.

## What we tried

- Move the default checks out of the working style into the root scripts folder.
- Keep that folder for defaults only.
- Give each optional part an owner and a home: personal in a working style, repo-wide in an extension folder.

## Why

A check that must always run cannot depend on something a user may remove. An option can come and go only if nothing default relies on it.

## What to do

- Ask of a new script: must it run for everyone? If yes, it goes with the defaults. If not, it goes with its owner.
- Never let a default check call into an optional part.

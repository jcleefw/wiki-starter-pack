---
title: Why the generator starts a wiki from a sample
topic: Checks
stage: decided
tags: [generator, pack, privacy]
rule: none
summary: The generator gives a team a new wiki that starts as a ready sample from pack/, and it copies only the saved version of the sample, so no private file reaches it.
---

# Why the generator starts a wiki from a sample

**Summary.** The generator gives a team a new wiki that starts as a sample: a ready example with the day-one files, taken from `pack/`. It copies only the saved version of the sample (the files git tracks), so a local file in the folder, such as a private answer, a scratch note or a test log, never reaches a team's wiki. It needs a new or empty folder, and it makes that folder's first commit before it turns the guard on.

## The sources

- `pack/`: the day-one files of every wiki.
- Git's file list for that folder.
- The commit guard, which refuses a commit on `main`.

## Cases

- **A copy of the folder.** Not recorded as an incident. Copying the folder as it stands takes whatever sits in it, including files git ignores.
- **The first commit.** The guard refuses a commit on `main`, so the generator commits first and turns the guard on after. The folder is new, so this is always the first commit.
- **A folder that already has files.** The generator stops. It does not start a wiki inside a clone.

## What we tried

- Ask git for the tracked files and copy those, keeping symlinks as links.
- Commit on `main`, then run the guard's install step.

## Why

What git tracks is what the team reviewed. What sits beside it is unreviewed and may be private. Copying only the first keeps a new wiki free of the second.

## What to do

- Add a file to the pack by tracking it.
- Never copy `pack/` with a plain folder copy.
- Test the generator with a stray untracked file in `pack/`. It must not appear.

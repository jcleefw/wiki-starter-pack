---
title: Why the generator copies only tracked files
topic: Checks
stage: decided
tags: [generator, pack, privacy]
rule: none
summary: The generator copies the files git tracks in pack/, so no local or private file reaches a new wiki.
---

# Why the generator copies only tracked files

**Summary.** The generator builds a new wiki from the files git tracks in `pack/`, and from nothing else. A local file in the folder, such as a private answer, a scratch note or a test log, never reaches a new wiki. The first commit is made on `main` before the guard is turned on, because the guard refuses commits on `main`.

## The sources

- `pack/`: the day-one files of every wiki.
- Git's file list for that folder.
- The commit guard, which refuses a commit on `main`.

## Cases

- **A copy of the folder.** Not recorded as an incident. Copying the folder as it stands takes whatever sits in it, including files git ignores.
- **The first commit.** The guard would refuse a first commit on `main`. The generator commits first and turns the guard on after.

## What we tried

- Ask git for the tracked files and copy those, keeping symlinks as links.
- Commit on `main`, then run the guard's install step.

## Why

What git tracks is what the team reviewed. What sits beside it is unreviewed and may be private. Copying only the first keeps a new wiki free of the second.

## What to do

- Add a file to the pack by tracking it.
- Never copy `pack/` with a plain folder copy.
- Test the generator with a stray untracked file in `pack/`. It must not appear.

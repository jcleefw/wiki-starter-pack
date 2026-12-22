---
title: Commit in groups by purpose
topic: Direction
stage: decided
tags: [commits, git, history]
rule: COMMIT_BY_PURPOSE
summary: Split mixed work into a few commits, each one purpose. Never one commit per file, and never one commit of unrelated work.
---

# Commit in groups by purpose

**Summary.** Split mixed work into a few commits, each with one purpose, such as a hook change with its test or a decision with its status line. Never make one commit per file, and never one commit of unrelated work. Stage files by name.

## The sources

- The changes waiting to be committed, which may serve more than one purpose.
- The commit history, read later by someone who wants to know why a change was made.

## Cases

Not recorded.

## What we tried

- One purpose per commit, with the files that belong to it, so a commit message can say why.
- Files that depend on each other go in the same commit, such as a change with its test.
- Stage files by name, so a commit holds only what was chosen.

## Why

A commit is read for its purpose. One commit per file splits a purpose across many commits, and none of them makes sense alone. One commit of unrelated work hides several purposes behind one message, and a reader cannot undo or review one without the others.

## What to do

1. List the changes waiting to be committed and group them by purpose.
2. Stage the files of one group by name, and commit them with a message that says the purpose.
3. Repeat for each group.
4. When a change and its test or its record belong together, commit them together.

---
title: A story names nothing that goes stale
topic: Learnings
stage: decided
tags: [stories, references, dates]
rule: NO_STALE_REFERENCES
summary: Name no branch, commit, row or plan, and use no date as a pointer. A date that is a fact stays.
---

# A story names nothing that goes stale

**Summary.** A story names no branch, commit, row, line number or tool plan, and uses no date as a pointer. It tells the context in words instead. Those names point into a repo that keeps moving, so a later reader has nothing to follow. A date that is part of what happened stays.

## The sources

- The stories in this folder, read by someone with no background, long after they were written.
- A repo whose branches come and go, whose rows get edited, and whose files move.

## Cases

- **A branch name.** An early draft said a change came from a named working branch. Once that branch is merged and deleted, the name leads nowhere, and the reader cannot tell what the branch was.
- **A date used as a pointer.** A draft cited a decision by its date. A row's date moves each time the row changes, so the citation soon points at the wrong row, or at none.
- **A line number or commit.** Both stop matching as soon as the file changes.
- **A tool's plan.** A hosting plan's limits change, and a story that rests on one dates itself.

## Dates: a pointer or a fact

A date is stale only when it stands for a record the reader would have to find. A date that is part of what happened stays, because a design proposal's filing date, for one, is a real fact. The test: does the reader need the date to understand what happened, or only to find something? The examples are made up.

| Remove: the date is a pointer | Why |
|---|---|
| "See the decision of 12 March." | The row's date changes each time the row is edited. |
| "This was fixed in the commit of 3 April." | The commit may be squashed, so the date points at no single record. |
| "As agreed in the status update of last Friday." | "Last Friday" shifts, and the status file keeps no history. |

| Keep: the date is a fact | Why |
|---|---|
| "A design proposal was filed in March. A second one filed in May replaced it." | The order is what the story is about. |
| "The vendor's contract ends on 30 June, so the integration must ship before then." | The deadline is a real constraint. |
| "The team agreed to freeze releases from 1 December to 5 January." | The window is the decision. |

## What we tried

Tell what happened and why, in plain words. Say "a working branch held client content" and not the branch's name. Say "the pack was first built as one large pull request" and not which one.

## Why

A story is read for its context: what went wrong, and why the rule exists. A name is only a pointer to that context, and the pointer breaks when the repo moves. Words about what happened keep their meaning.

## What to do

- Write the situation, not its label.
- Check a draft for branch names, commits, row references, line numbers, plan names and dates used as pointers before you commit it.
- Keep a fact only if a reader years later could still follow it without looking anything up.

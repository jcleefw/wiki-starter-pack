---
title: Closed stays closed
topic: Direction
stage: decided
tags: [status, working-style, user-decisions]
rule: CLOSED_STAYS_CLOSED
summary: Never reopen an item the user closed. A row the user removes from the status file stays removed.
---

# Closed stays closed

**Summary.** Never reopen an item the user closed. A row the user removes from the status file is closed, and the agent does not add it back. The user removes rows by hand because they are not the user's concern.

## The sources

- The status file, where the user keeps what needs their attention.
- Items the user has decided to close: a question, a follow-up or a row.

## Cases

- **A row the user removed by hand.** Removing it is the user's answer: this is not my concern. Adding it back overrides that answer, and puts back the clutter the user took out.
- **A closed item reopened.** Not recorded.

## What we tried

Treat a removal, or a close, as final. Do not add the item back, and do not raise it again.

## Why

A closed item is a decision. The user has already weighed it. Raising it again asks them to decide twice, and it hides what still needs their attention.

## What to do

- Leave a removed row out, even if the work seems unfinished.
- If you think a closed item matters again, say why in the reply, and let the user reopen it.

---
title: Closed stays closed
topic: Direction
stage: decided
tags: [status, working-style, user-decisions]
rule: CLOSED_STAYS_CLOSED
summary: Never reopen an item the user closed. A row the user removes from the status file stays removed.
---

# Closed stays closed

**Summary.** Never reopen an item the user closed. A row the user removes from the status file is closed, and the agent does not add it back. The user removes rows by hand because they are not the user's concern. One exception: an updated source clearly contradicts the earlier decision. Then the agent asks the user whether to reopen it. A vague question that comes back is not a contradiction.

## The sources

- The status file, where the user keeps what needs their attention.
- Items the user has decided to close: a question, a follow-up or a row.

## Cases

- **A row the user removed by hand.** Removing it is the user's answer: this is not my concern. Adding it back overrides that answer, and puts back the clutter the user took out.
- **The same content fed in again.** This happened many times. The same content came back in, and a closed item came back with it.
  - The source said clearly that it should not return, or the source was fixed so it should not return. The item returned anyway.
  - The agent read the text differently from how a human would, and raised the same question again.
  - A leading word in an updated version triggered the same question again.
  - Each time, the agent added the question back as something to ask, instead of asking the user whether to reopen it.

## What we tried

Treat a removal, or a close, as final. Do not add the item back, and do not raise it again. Ask the user only when an updated source clearly contradicts the decision.

## Why

A closed item is a decision. The user has already weighed it. Raising it again asks them to decide twice, and it hides what still needs their attention.

## What to do

- Leave a removed row out, even if the work seems unfinished.
- When content is fed in again, check each question against what the user closed. Do not add it back as a question to ask.
- If an updated source clearly states a contradiction to a decision made earlier, ask the user whether to reopen it. Do not reopen it yourself.
- If the question is only vague, or a leading word triggered it again, leave it closed.

---
title: Closed stays closed
topic: Direction
stage: decided
tags: [status, working-style, user-decisions]
rule: CLOSED_STAYS_CLOSED
summary: Never reopen an item the user closed. A row the user removes from the status file stays removed.
---

# Closed stays closed

**Summary.** Never reopen an item the user closed. A row the user deletes from the status file is closed, and the agent does not add it back. The user deletes a row because it is not their concern. One exception: new material clearly contradicts the earlier decision. Then the agent asks the user whether to reopen it, and does not reopen it alone. A vague question that comes back is not a contradiction.

## The sources

- **The status file:** a short list of open work, kept so the user can see at a glance what needs their attention.
- **A closed item:** a question, a follow-up or a row that the user has decided on or deleted.
- **Source material fed in:** a document, thread or transcript the user adds to the wiki, which the agent reads to update the wiki. The same material can be added again in a newer version.

## Cases

- **A row the user deleted by hand.** Deleting it was the user's answer: this is not my concern. Adding it back overrides that answer and puts back the clutter the user took out.
- **A newer version of the same material.** This happened many times. The agent read the new version and a closed item came back with it. In each case the agent added the question to the status file, and did not ask the user whether to reopen it. It happened in three ways:
  - The material said clearly that the question should not return, or the material was fixed so it should not. The question returned anyway.
  - The agent read the wording differently from how a person would, and raised the same question again.
  - A new word at the start of a sentence in the newer version made the agent treat an old question as new.

## What we tried

Treat a deletion, or a close, as final. Do not add the item back, and do not raise it again. Ask the user only when new material clearly contradicts the decision.

## Why

A closed item is a decision, and the user has already weighed it. Raising it again asks them to decide twice, and it hides what still needs their attention.

## What to do

- Leave a deleted row out, even when the work seems unfinished.
- When the same material comes in again, check each question against what the user closed before you add it as a question to ask.
- When new material clearly contradicts a decision made earlier, ask the user whether to reopen it. Do not reopen it yourself.
- When the question is only vague, or one new word made it look new, leave it closed.

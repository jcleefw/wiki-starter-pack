---
title: An example sets tone, and the user's facts stay
topic: Direction
stage: decided
tags: [writing, user-input, working-style]
rule: KEEP_USER_FACTS
summary: A user's example shows the tone, not the full content. Keep every fact the user gave when you cut text.
---

# An example sets tone, and the user's facts stay

**Summary.** A user's example shows the tone, not the full content. Keep every fact. When the agent cuts its own text, it keeps every fact the user gave, with the grammar fixed. That includes the explanation in a correction. Trimming once dropped the user's input.

## The sources

- Examples the user gives: a sample sentence, a sample answer, a sample row.
- Corrections, where the user explains what was wrong and why.
- The agent's own drafts, which it cuts down for length.

## Cases

- **Trimming dropped the user's input.** The agent shortened text, and facts the user had given went with the cut. The user had to give them again.
- **An example read as the whole content.** Not recorded.

## What we tried

- Treat an example as a guide to tone only.
- Keep every fact the user gave, and fix only the grammar.
- Keep the explanation in a correction, since it says why.

## Why

The user's facts are the input the work depends on. Cutting for length is the agent's choice. Dropping the user's words costs them the effort of saying it again, and the explanation in a correction is what stops the same mistake.

## What to do

- Read an example for its tone, and take the facts from what the user said.
- Cut your own words first. Cut a user's fact only when the user agrees.
- Before sending a trimmed text, check that each fact the user gave is still in it.

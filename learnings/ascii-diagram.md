---
title: Draw visual aids as ASCII in chat
topic: Direction
tags: [visuals, ascii, working-style]
rule: ASCII_DIAGRAM
summary: A visual aid defaults to a simple ASCII diagram in chat. An artifact only when the user asks.
---

# Draw visual aids as ASCII in chat

**Summary.** When a picture would help, draw a simple ASCII diagram in chat. Make a Claude artifact only when the user asks for one. Plain text costs fewer tokens than an artifact, and it is easy to read in a terminal and to review in a diff.

## The sources

- Chat answers where a diagram would explain a flow or a structure.
- Claude artifacts: separate pages the agent can publish.

## Cases

Not recorded.

## What we tried

Default to a small ASCII diagram in the reply. Publish an artifact only on request.

## Why

- **Cost:** A diagram in text is cheap. An artifact is a whole page to write.
- **Reading:** Text shows in a terminal, where much of the work happens.
- **Review:** Text sits in a diff, so a change to it can be checked. A page cannot.

## What to do

- Draw the diagram in the reply, and keep it small.
- Offer an artifact only when the user asks for one.

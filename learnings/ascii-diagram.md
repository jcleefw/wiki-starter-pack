---
title: Draw visual aids as ASCII in chat
topic: Direction
stage: decided
tags: [visuals, ascii, working-style]
rule: ASCII_DIAGRAM
summary: A visual aid defaults to a simple ASCII diagram in chat. An artifact only when the user asks.
---

# Draw visual aids as ASCII in chat

**Summary.** When a picture would help, draw a simple ASCII diagram in chat. A diagram helps the user see an architecture or a flow, and correct it on the spot. Make a Claude artifact only when the user asks for one. Plain text costs fewer tokens than an artifact, and it is easy to read in a terminal and to review in a diff.

## The sources

- Chat answers where a diagram would explain a flow or a structure.
- Claude artifacts: separate pages the agent can publish.

## Cases

Each case alone leads to the same rule.

- **Architectural flow.** The user sees how the parts connect and in what order, without reading a description of it.
- **Architectural structure.** The user sees what contains what and how the pieces sit together.
- **User flow.** The user sees each step a person takes, and can spot a step that is missing or wrong.
- **Correcting on the spot.** When the agent only describes a design in words, the user must picture it and check it in their head. A diagram is concrete. If it is wrong, the user can point at the line to change.

## What we tried

Default to a small ASCII diagram in the reply. Publish an artifact only on request.

## Why

- **Direction:** A concrete layout gives the user something to correct. A theoretical description gives nothing to point at.
- **Cost:** A diagram in text is cheap. An artifact is a whole page to write.
- **Reading:** Text shows in a terminal, where much of the work happens.
- **Review:** Text sits in a diff, so a change to it can be checked. A page cannot.

## What to do

- Draw the diagram in the reply, and keep it small.
- Offer an artifact only when the user asks for one.

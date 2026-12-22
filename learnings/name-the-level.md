---
title: Name the level before a decision
topic: Direction
stage: decided
tags: [decisions, workshop, pack]
rule: NAME_THE_LEVEL
summary: Say whether a decision is for the workshop or the pack before recording it.
---

# Name the level before a decision

**Summary.** This repo does two jobs, so every decision belongs to one of two levels. The workshop is this repo: the place where the starter pack is built, and a working example of how to govern the work. The pack is the set of starting files every new wiki receives. Name the level before deciding. A workshop choice reaches the pack only as a default that a team can turn off, and only after the user says so.

## The sources

- **The workshop:** this repo's own rules, records and checks. They are how the pack gets built, and they show good practice by example.
- **The pack:** what a team receives when it starts a wiki. It has to work for teams the builder never met.
- **A knowledge area:** one part of a wiki, with its own folder and its own decisions file. The pack's rules reach every area, so a rule shipped to the pack affects all of them.
- **The correction loop:** four steps an agent follows whenever the user corrects it: judge, fix, enforce, record.

## Cases

- **Decisions made against the wrong level.** The level was not stated, and a decision was recorded in one place while it was meant for the other. A workshop habit was built into the pack, or a pack question was settled as a workshop rule. The user noticed only later that decisions were not being made, or recorded, in the right area.
- **Workshop habits shipped as pack defaults.** Some checks began as the builder's own habits and went into the pack unasked. Later they had to be listed as options for the pack's users to decide.
- **A workshop rule offered to the pack.** The correction loop began as a workshop rule that protects the records. A wiki keeps records too, in each knowledge area's decisions file, and not every role may change them. The user agreed to ship the loop as a default a team can turn off, with a record step that depends on the role.

## What we tried

- Name the level before every decision.
- Keep two sets of decisions: how the workshop sets a good example, and how generically the pack can be built.
- Send a workshop choice to the pack only as a default that can be turned off, after the user says so.

## Why

The builder and a team using the pack are different readers with different needs. An unnamed level lets a decision land in the wrong set and mislead whoever reads it next.

## What to do

State the level in the decision. If it is the pack, ask the user and make it switchable.

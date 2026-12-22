---
title: Name a person by role, not by name
topic: Direction
stage: decided
tags: [people, roles, profile]
rule: ROLE_NOT_TITLE
summary: Name a person by role or say "the user". Name a person only when a people file resolves it.
---

# Name a person by role, not by name

**Summary.** Instruction and record files name a person by role, or say "the user". They name a person only when a people file resolves the name, and then they give the role too. A role tells the reader why someone said or decided something. A name alone does not.

## The sources

- The instruction and record files, which the pack will inherit.
- A people file, where a team keeps who is who: name, aliases, organization and role. Not every wiki has one.
- The profile, which holds the role of the user working with the agent (`USER_TYPE`).

## Cases

- **No people file.** A generic file that names a particular person means nothing to a reader who does not know them.
- **A people file exists.** Even then, the role is the better label. A reader who meets a name can look up the title, and the role explains the statement or decision.
- **The same role at two levels.** The workshop has a builder who builds the starter pack. A wiki made from the pack has its own builder, who changes that wiki's setup. The two never meet. A wiki is a clone, so the workshop's builder does not influence it, and a reader of a wiki looks at the wiki in its own context, where there is one builder.
- **The user's own role.** The profile holds it, so a file says the role the profile gives, for example the builder, and not a title the author assumed.

## What we tried

Write a role, or "the user". Write a name only when the people file resolves it, and give the role next to it.

## Why

A name says who. A role says why they said it or decided it. A decision is only as useful as the context that explains it.

## What to do

- In a generic file, write a role or "the user".
- In a page about a real person, write the name from the people file and the role from the same row.
- Use the roles the profile defines. Do not invent a title.
- Read a role inside the repo you are in. Do not qualify it with the level.

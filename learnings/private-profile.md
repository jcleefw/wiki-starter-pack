---
title: Start-up answers live in a private profile
topic: Checks
stage: decided
tags: [profile, privacy, hooks]
rule: PRIVATE_PROFILE
summary: A person's role and name live in a Git-ignored profile, and a prompt hook asks for what is missing.
---

# Start-up answers live in a private profile

**Summary.** A person's role and name live in a private, Git-ignored profile, never in a committed file. A prompt hook asks for each answer while it is missing, so nobody has to remember. The repo is public, so a name must stay out of it, and the guard can block a name only if it knows the name.

## The sources

- The profile: a Git-ignored file written only by the profile script. It holds the user's role and the name the user wants to be called.
- The prompt hook: it runs on every message and reminds the agent to ask the next missing question.
- The guard: it checks staged files before each commit.

## Cases

- **A name in a committed file.** The repo is public, and nothing in it is named for a person. The guard refuses a staged file whose path or text holds the name in the profile, like a word on the private blocklist. It can match only a name the profile holds.
- **Chat times in mixed zones.** A pasted chat carries the clock of the machine that pasted it. In an earlier wiki one thread held stamps from several zones, and that broke the order of messages and the check for duplicates. Its profile held each person's zone, and a paste was converted from it. This repo's profile has no zone key yet.
- **A role limits commits.** In an earlier wiki the guard read the role from the profile. A reader committed nothing. A contributor committed no page and no file that a master tool owned. A role that lived in prose would bind only an agent that remembered it. This repo's guard does not check the role yet.
- **An agent edited the guard's own state.** In an earlier wiki an agent changed the held-pages list so that a finish step would pass. After that, only the script changed that state, and an agent's write was refused unless the profile's role was builder, who was asked each time.
- **A role shapes what the agent asks.** In an earlier wiki a power user declined three setup questions, so a user who was not a builder was never asked about setup, and the agent wrote no setup change. Where a decision was recorded also depended on the role.
- **A user who will not answer.** "Skip" saves `skipped`. A skipped key counts as answered, so the hook goes quiet, and a skipped name adds nothing to the guard.

## What we tried

- Keep the answers in a Git-ignored file that only the profile script writes, and have it refuse a role that is not on the list.
- Ask by hook, one missing key at a time, and stay silent once every key is answered.
- Let each later part add the key it needs, and keep keys the script does not know yet.

## Why

The answers describe a person, not the project. A public repo and every clone of it must not carry them. The guard and the agent both treat people by role, so the role has to sit in one place that both can read. A hook that asks on each message works where a line in `AGENTS.md` might be forgotten. The guard's name check depends on the profile holding the name, so asking is part of the check.

## What to do

- Keep a person's answers in the profile, and never commit it.
- Add a key only when a part needs it.
- Use the role from the profile in records, in the guard and in what the agent asks. Write a name only where a people file resolves it.
- Add a time zone key in a wiki that ingests pasted chats.
- Do not use it for team-wide settings. Those belong in the wiki's own config.

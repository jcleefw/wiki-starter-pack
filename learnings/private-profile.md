---
title: Why a role, and why it lives in a private profile
topic: Checks
stage: decided
tags: [profile, roles, privacy, hooks]
rule: PRIVATE_PROFILE
summary: A role tells the guard and the agent what a person may change. The role and name live in a Git-ignored profile, and a prompt hook asks for what is missing.
---

# Why a role, and why it lives in a private profile

**Summary.** A role answers one question: what may this person change? Without it, the guard and the agent treat everyone alike. A reader could commit, a maintainer could change a rule every knowledge area shares, and an agent would ask about changes the user cannot make. The role and the name live in a private, Git-ignored profile, because they describe a person and the repo is public. A prompt hook asks for each answer while it is missing, so nobody has to remember.

## The sources

- The roles: reader, maintainer and builder.
- The profile: a Git-ignored file written only by the profile script. It holds the user's role and the name the user wants to be called.
- The prompt hook: it runs on every message and reminds the agent to ask the next missing question.
- The guard: it checks staged files before each commit.

## Cases

- **A role limits commits.** In an earlier wiki the guard read the role from the profile. A reader committed nothing. A contributor committed no page and no file that a master tool owned. A role that lived in prose would bind only an agent that remembered it. This repo's guard does not check the role yet.
- **A shared change reaches everyone.** A rule or template that every knowledge area shares reaches all of them. A change made for one area's need then lands on the others. Not recorded: an incident where it did.
- **Questions the user cannot act on.** In an earlier wiki a user who was not a builder declined three questions about a setup change. Each time the agent asked, the user had to say no to something they could not do.
- **An agent edited the guard's own state.** In an earlier wiki an agent changed the held-pages list so that a finish step would pass. After that, only the script changed that state, and an agent's write was refused unless the profile's role was builder, who was asked each time.
- **A name in a committed file.** The repo is public, and nothing in it is named for a person. The guard refuses a staged file whose path or text holds the name in the profile, like a word on the private blocklist. It can match only a name the profile holds.
- **Chat times in mixed zones.** A pasted chat carries the clock of the machine that pasted it. In an earlier wiki one thread held stamps from several zones, and that broke the order of messages and the check for duplicates. Its profile held each person's zone, and a paste was converted from it. This repo's profile has no zone key yet.
- **A fourth role.** An owner role for each knowledge area was cut from the day-one list. A wiki holds several knowledge areas, so the role returns, in a later part, once the pack guard can tell whose area a file is in.
- **A user who will not answer.** "Skip" saves `skipped`. A skipped key counts as answered, so the hook goes quiet, and a skipped name adds nothing to the guard.

## What we tried

Split what each role may change:

| Role | May change |
|---|---|
| Reader | Nothing |
| Maintainer | Sources, pages (only in an ingest) and its own knowledge area's decisions |
| Builder | Everything else: shared rules, templates, scripts, skills, agents, hooks and config |

- Keep a rule that only one knowledge area needs in that area's decisions file, so it never reaches the others.
- Have the agent say a builder must make a setup change, instead of asking a user who cannot.
- Keep the answers in a Git-ignored file that only the profile script writes, and have it refuse a role that is not on the list.
- Let a number pick the role, so nobody types the word and mistypes it. The word still works.
- Ask by hook, one missing key at a time, and stay silent once every key is answered.
- Let each later part add the key it needs, and keep keys the script does not know yet.

## Why

A role is what a person may do. The guard and the agent both need that answer, and a file both can read gives it to them. An agent should ask a person only about what they can decide. A shared file affects every knowledge area, so one role owns it. The answers describe a person, not the project, so they stay private. The guard's name check depends on the profile holding the name, so asking is part of the check. A hook that asks on each message works where a line in `AGENTS.md` might be forgotten.

## What to do

- Keep a person's answers in the profile, and never commit it.
- Before an agent asks about a change, check whether the user's role may make it.
- Add a key only when a part needs it. Add a time zone key in a wiki that ingests pasted chats.
- Use the role from the profile in records, in the guard and in what the agent asks. Write a name only where a people file resolves it.
- A role is not security. The profile is a local file, so the check stops mistakes, not misuse.
- In the pack, ask the role only. The pack's `AGENTS.md` says a user who is not a builder is never asked about a setup change, and the profile hook asks nothing else.
- Do not use the profile for team-wide settings. Those belong in the wiki's own config.

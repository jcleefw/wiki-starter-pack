---
title: Why a role, and why it lives in a private profile
topic: Checks
stage: decided
tags: [profile, roles, privacy, hooks]
rule: PRIVATE_PROFILE
summary: A role tells the guard and the agent what a person may change. The role and name live in a Git-ignored profile, and a prompt hook asks for what is missing.
---

# Why a role, and why it lives in a private profile

**Summary.** A role answers one question: what may this person change? Without it, the commit check and the AI agent treat everyone alike. A reader could commit, a maintainer could change a rule that every part of the wiki shares, and the agent would ask about changes the user cannot make. The role and the user's name live in a private file that Git ignores, because they describe a person and the repo is public. A small script asks for each answer while it is missing, so nobody has to remember.

## The sources

Words this story uses:

| Word | Meaning |
|---|---|
| Role | What a person may change: reader, maintainer or builder |
| Knowledge area | One part of a wiki, with its own folder and its own decisions file |
| Profile | A private file, ignored by Git, written only by the profile script. It holds the user's role and the name the user wants to be called. |
| Guard | A script that checks the staged files before every commit and refuses a commit that breaks a rule |
| Prompt hook | A script that runs each time the user sends a message and reminds the agent to ask the next missing profile question |
| Ingest | Adding a source document to the wiki and updating its pages from it |

## Cases

The cases come from wikis built before this pack, unless a row says it is this repo.

| Case | What happened |
|---|---|
| A role limits commits | The guard read the role from the profile. A reader committed nothing. A contributor (an earlier role) committed no page and no file that another tool owned. A role written only in prose would bind only an agent that remembered it. This repo's guard does not check the role yet. |
| A shared change reaches everyone | A rule or template that every knowledge area shares reaches all of them, so a change made for one area's need lands on the others. Not recorded: an incident where it did. |
| Questions the user cannot act on | A user who was not a builder declined three questions about a setup change. Each time the agent asked, the user had to say no to something they could not do. |
| An agent edited the guard's own record | An agent changed the list of held pages, a record the guard keeps, so that the step that finishes an ingest would pass. After that, only the script changed that record. An agent's write was refused unless the profile's role was builder, and the builder was asked each time. |
| A name in a committed file | The repo is public, and nothing in it is named for a person. The guard refuses a staged file whose path or text holds the name in the profile, as it does for a word on the private blocklist. It can match only a name the profile holds. |
| Chat times in mixed zones | A pasted chat carries the clock of the machine that pasted it. One thread held stamps from several time zones, which broke the order of messages and the check for duplicates. That profile held each person's zone, and a paste was converted from it. This repo's profile has no zone key yet. |
| A follow-up after an ingest | A maintainer who adds a source may need to leave work for itself, for the area's owner or for a builder. The status file is where that work is listed, so a maintainer may add rows to it. |
| A fourth role | An owner role for each knowledge area was cut from the day-one list. A wiki holds several knowledge areas, so an owner role may come back. It is parked until use cases are gathered. |
| A user who will not answer | Answering "skip" saves `skipped`. A skipped key counts as answered, so the prompt hook goes quiet, and a skipped name adds nothing to the guard. |

## What we tried

A role limits what a person may change:

| Role | May change |
|---|---|
| Reader | Nothing |
| Maintainer | Sources, pages (only in an ingest), its own knowledge area's decisions and rows in the status file |
| Builder | Everything else: shared rules, templates, scripts, skills, agents, hooks and config |

The rest of the design:

- A rule that only one knowledge area needs stays in that area's decisions file, so it never reaches the others.
- The agent says a builder must make a setup change, instead of asking a user who cannot.
- The answers sit in a Git-ignored file that only the profile script writes. The script refuses a role that is not on the list.
- A number picks the role, so nobody types the word and mistypes it. The word still works.
- The prompt hook asks one missing key at a time, and stays silent once every key is answered.
- Each later part adds the key it needs, and the script keeps keys it does not know yet.

## Why

A role is what a person may do. The guard and the agent both need that answer, and a file both can read gives it to them. An agent should ask a person only about what they can decide. A shared file affects every knowledge area, so one role owns it. The answers describe a person and not the project, so they stay private. The guard's name check works only when the profile holds the name, so asking is part of the check. A hook that asks on every message works where a line in `AGENTS.md` might be forgotten.

## What to do

- Keep a person's answers in the profile, and never commit it.
- Before an agent asks about a change, check whether the user's role may make it.
- Add a key only when a part needs it. Add a time zone key in a wiki that ingests pasted chats.
- Use the role from the profile in records, in the guard and in what the agent asks. Write a name only where a people file (a page listing who is who) resolves it.
- Treat a role as a guard against mistakes, not against misuse. The profile is a local file, so anyone can edit it.
- In the pack, ask the role only. The pack's `AGENTS.md` says a user who is not a builder is never asked about a setup change, and the prompt hook asks nothing else.
- Keep team-wide settings out of the profile. They belong in the wiki's own config.

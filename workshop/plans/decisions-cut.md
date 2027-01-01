---
title: Cut the decisions a script already holds
status: proposed
owner: Builder
created: 2027-01-01
updated: 2027-01-01
decisions: workshop/decisions.md
---

# Plan: cut the decisions a script already holds

The user approved the obvious cuts, and they are applied: each row that a script enforces, or whose words a loaded file repeats, with no rejected option to lose. The remaining rows in the following tables wait for the user's yes.

## The test for each row

| Verdict | When |
|---|---|
| Cut | A script, or a file agents already load, holds the decision and any reason a future agent needs |
| Shorten | The same is true, but the row also holds a reason or a rejected option written nowhere else |
| Keep | The part is not built, the row rejects something or says what is left out, or a story needs the row |

## What was checked

- Each script's header, code or tests were read for the row it covers.
- In a new test wiki, the guard refused a commit on `main`, a phone number in `people.md` and two options that clash.
- In the same wiki, `add` removed a private email and Australian phone numbers, and kept `support@` and other long numbers.
- With the cut applied to a scratch copy, the story check and the workshop tests passed.

## Rows

Every row in `workshop/decisions.md` that is not in the following tables stays as it is.

### Cut

The rows left here hold no script. Each needs a closer look before it is cut.

| Decision | What already holds it |
|---|---|
| The three roles | The guard's `READER_COMMIT` stops a reader. The pack `AGENTS.md` holds the rest, as text only. |
| The pack ships the correction loop | No script. The pack `AGENTS.md` holds it in full. |
| Never ask a non-builder about setup | No script. The pack `AGENTS.md` holds it in full. |
| What goes in the working style | No script. The two `AGENTS.md` files already show the split. |
| The pack's goal | No script. The Goal in `AGENTS.md` says the same. |

### Shorten

| Decision | What the row would say |
|---|---|
| The model guard | Workshop level: agents and headless runs default to a cheap model. Rejected: forcing one model on every agent, which overrides the redaction agent's `haiku`. |
| How a knowledge area starts | Pack level: a new knowledge area starts with no fixed page kinds, and its first ingest writes them. Reason: a team cannot pick folders before it has a page. |
| Several knowledge areas | Pack level: a wiki holds several knowledge areas, and the generator makes exactly one on day one. The part is a knowledge area, in full. Stories: [settled-taxonomy](../../learnings/settled-taxonomy.md), [several-knowledge-areas](../../learnings/several-knowledge-areas.md). |
| Timestamps and page front matter | Pack level: the shipped timestamp format is a date only, and every page starts with `title`, `summary`, `created` and `updated`. Reason: an ingest agent cannot know the time of day, and a page needs fields that `check` can read. |
| The `add` step | Pack level: the `wiki-redaction-agent` stays on the cheaper `haiku` model on purpose. Reason: redaction is cheap work. |
| Status warnings | Pack level: every wiki ships a `status.md`, and the pack has no `status-trim` skill. Reason: how a builder judges and cuts rows may differ from the workshop's. |
| Support emails | Pack level: pass 1 keeps role mailboxes such as `support@` at any domain. Rejected: a `redaction.publicContacts` list that the user confirms address by address, a question per add for a rare case. |
| Australian phone numbers | Pack level: a format a script can match is removed by pass 1, not left to the agent's judgement. Rejected: removing any long number in a source, which would take dates and readings. |
| Private wiki and names | Pack level: names stay in a public wiki too, since a reader needs to know who said or decided what. Redaction removes only contact details. Rejected: a public wiki swapping names for roles. |
| The private source cache | Workshop level: the private source cache is inside the repo, in the git-ignored `.agents/cache/`. Reason: refetching costs time and tokens. Rejected: a cache outside the repo. |
| The Remove rules | Pack level: the Remove rules run in every wiki, private ones too. Rejected: lighter redaction for a private wiki. |
| Never name a client | Committed files call the client test bed "the benchmark wiki", never by the client's name. Reason: the repo is public. |
| The session-start hook | Workshop level: the session-start hook loads only `status.md` and the Topics line. Left out from the `restructure` version: the profile, the rules copy and the question template. |
| The trim scripts | Workshop level: the decisions trim script runs by hand, never in the guard. Reason: the long rows already in `decisions.md` would warn every time. |

## What is lost

- An agent that searches only `workshop/decisions.md` no longer finds a cut row. It must search the scripts and `AGENTS.md` files too, as `CHECK_BEFORE_CLAIM` already asks.
- The history of a cut row stays in Git.

## Next

The same test can run on the rules in the `AGENTS.md` files. That is a separate step, after this one.

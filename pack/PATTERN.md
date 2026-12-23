# The wiki pattern

The intended model of a wiki built from this pack. It names no domain and no source tool: a project fills those in. The README says what works today.

## What this is

- A wiki that agents write from the sources a team adds.
- Each fact on a page cites the source file it came from.
- People read the pages and ask questions. Agents write the pages, and scripts check them.
- The rules and decisions live in the repo, so any agent can follow them.

## Principles

| Principle | Meaning |
|---|---|
| Sources hold the truth | A page is never the place where a fact is edited. To change a fact, change or add a source. |
| Every fact cites a source | A reader follows a footnote to the file the fact came from. |
| Pages hold only what sources state | An answer to a question is never saved as a page. An answer worth keeping comes in as a source. |
| Scripts do mechanics, agents do judgement | A script checks a rule when it can. An agent reads for meaning. |
| Rules live in the repo | Nothing important sits in an assistant's private memory. |
| Gates before trust | Redaction, review, checks and a commit guard stand between a source and a page. |

## Knowledge areas

A wiki is built from knowledge areas. A knowledge area is a team, an epic or the whole project. Each one has its own sources, pages and decisions.

- A new wiki starts with one knowledge area, so adding another is adding a folder.
- Knowledge area folders stay flat. Each one names its parent in `knowledge-area.json`, so a knowledge area can move without moving folders or breaking links.
- A rule that only one knowledge area needs goes in that knowledge area's `decisions.md`.

## Folder layout

Each knowledge area is a folder in `knowledge-areas/`.

```
knowledge-areas/<name>/
├─ knowledge-area.json    name, parent and owner
├─ decisions.md           rules this knowledge area adds
├─ sources/               the files the team added
│  └─ ADDED.md            when and where each non-Markdown source came from
├─ pages/
│  ├─ subjects/           one page per main thing the wiki is about
│  ├─ concepts/           an idea several subjects share
│  └─ how-to/             the steps to do one task
├─ index.md               every page, with a one-line summary
└─ log.md                 one entry per ingest
```

The first ingest writes `index.md` and `log.md`. Scripts write both.

## Sources

A source is any file the wiki is built from. It sits in a knowledge area's `sources/` folder, and the wiki never edits it. To change a fact, add a new source or replace the old one.

## Keep an answer

Ask writes nothing. An answer worth keeping comes in as a source, so a page still holds only what a source states.

```
ask ──► answer in chat
          │  the user asks to keep it
          ▼
       add ──► redaction ──► gate ──► sources/answer-<date>-<topic>.md
                                          │
                                       ingest
                                          ▼
                                        pages
```

1. The agent writes the answer to a file, with its footnotes.
2. A person reads each new claim, and confirms it or leaves it unconfirmed.
3. A maintainer brings the file in with add, like any source: redaction, then the gate. A reader commits nothing, so a reader asks a maintainer.
4. The next ingest writes its facts onto pages.

An answer file starts with front matter:

```
---
kind: answer
question: "Do site A and site B share a quota?"
confirmed-by: maintainer
added: 2026-12-23 10:15
---
```

| Field | Holds |
|---|---|
| `kind` | `answer`, so ingest and readers know the file came from the wiki |
| `question` | What was asked |
| `confirmed-by` | The role of the person who confirmed the new claims |

Ingest treats each claim in an answer by what backs it:

| Claim | On the page |
|---|---|
| A fact the answer footnoted | Cites the original source, not the answer |
| A new claim a person confirmed | Cites the answer file, marked `(answer)` |
| A new claim nobody confirmed | An open question, not a fact |

```
Site A and site B share no quota.[^2]

[^2]: sources/answer-2026-12-23-site-limits.md (answer)
```

## Pages

| Kind | What it is |
|---|---|
| Subject page | One of the main things the wiki is about. The project names its subject kind in `wiki.config.json`, such as service, client or component. |
| Concept page | An idea several subjects share, explained once |
| How-to page | The steps to do one task, and the conditions before them |

A page is made of:

- **Facts:** one sentence each, citing one source file in a footnote.
- **Open questions:** what the sources do not answer.
- **Contradictions:** two sources that disagree. The page shows both and picks neither.
- **Placeholders:** `[removed: <kind>]` where redaction took a value out.

```
The limit applies per site.[^1]

[^1]: sources/meeting-notes-2026-03-02.md
```

## Run steps

```
 add ──► sources ──► ingest ──► pages ──► ask
                                  │
                                check (every step and every commit)
```

| Step | What it does | Who runs it |
|---|---|---|
| Add | A source enters a knowledge area. Redaction removes private details, and a gate commits the file or holds it back. | Maintainer |
| Ingest | The sources that changed since the last ingest become page changes. A fact finder pulls cited facts, a page writer updates pages, and a reviewer agrees or blocks each changed page. | Maintainer |
| Ask | Answers a question from the pages with citations, and says when the wiki does not know. It writes nothing. | Anyone |
| Check | Footnotes, placeholders, front matter, links and timestamps | A script |

The changes of an add or an ingest go on a branch and reach `main` by pull request.

## Roles

| Role | Does | Commits |
|---|---|---|
| Reader | Reads and asks | Nothing |
| Maintainer | Adds sources and runs ingests | Sources and pages, by pull request |
| Builder | Changes the rules, scripts, skills and agents | Anything, by pull request |

Each person's answer to the start-up question (role) stays in a private, Git-ignored profile.

## Timestamps

Sources, pages and logs carry timestamps in one format. The project sets the format, and the pack ships a default.

```json
{ "timestamps": { "format": "YYYY-MM-DD HH:mm" } }
```

Scripts read the format from `wiki.config.json` and never hard-code one.

## What the pack never assumes

- **A domain.** The project names its subject kind.
- **A source tool.** A team brings its own.
- **A time format.** The project sets it.
- **One team.** A wiki can grow to many knowledge areas.

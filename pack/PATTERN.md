# The wiki pattern

How a wiki built from this pack works. It names no domain and no source tool: a project fills those in.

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
| Scripts do mechanics, agents do judgement | A script checks a rule when it can. An agent reads for meaning. |
| Rules live in the repo | Nothing important sits in an assistant's private memory. |
| Gates before trust | Redaction, review, checks and a commit guard stand between a source and a page. |
| Start small, grow on evidence | A wiki starts with the seed and adds a fix only when it shows the mess that fix solves. |

## Stages

A wiki starts as the **seed**: the smallest setup that adds, ingests, answers and checks. It grows by adding **fixes** from a **catalog**.

```
 seed ──► use ──► mess signals ──► person decides ──► evolve
  ▲                                                      │
  └──────────── wiki with the approved fixes ◄───────────┘
```

- **Mess signal:** something a script can see, such as a page that keeps growing, sources no page cites, or the same question asked twice.
- **Person decides:** the agent shows the signals. A person makes the "too messy" call.
- **Evolve:** reads the signals, matches catalog fixes, and shows two options: fix in place, or start again with a setup built from questions about the sources. It applies only what the person approves.

## Knowledge areas

A wiki is built from knowledge areas. A knowledge area is a team, an epic, or the whole wiki. Each knowledge area has its own sources, pages, decisions and owner. Knowledge shared by several knowledge areas sits above them.

- The seed starts with one knowledge area, so adding a knowledge area is adding a folder.
- Knowledge area folders stay flat. Each one names its parent in `knowledge-area.json`, so a knowledge area can move without moving folders or breaking links.
- A rule that only one knowledge area needs goes in that knowledge area's `decisions.md`.

Open: owners and user levels per knowledge area, whether a question searches all knowledge areas, and how a finished knowledge area retires.

## Sources

A **source** is any file the wiki is built from. It sits in a knowledge area's `sources/` folder, and the wiki never edits it.

| Kind | What it is | In the seed |
|---|---|---|
| Document | A file a person adds: notes, a spec, a converted PDF | Yes |
| Copied page | A copy of a page from an outside tool, with `origin:` naming where it came from | Yes, as a format. Copying it in is done by hand. |
| Conversation | Timestamped messages: a chat export or meeting notes | No, a catalog fix |
| Outside repo | Another Git repo, cloned read-only | No, a catalog fix |

- **Fields:** a Markdown source carries its fields, such as when it was added and where it came from, in front matter. Any other text file gets a row in its knowledge area's `sources/ADDED.md`. Binary files are not supported yet.
- **Held:** when the add agent judges a source unsafe or of no value, the source moves to its knowledge area's `held/` folder, which Git ignores, with the reason in `held/HELD.md`. A hold should be rare. Frequent holds mean the person adding sources needs help.
- **Fetcher:** brings in one item from one tool. The seed ships none. Each tool's fetcher is a catalog fix.
- **Original home:** the place a source's content is kept up to date, if there is one. It is a setting, off by default. With one set, a reader fixes a fact there, and the next add and ingest bring the fix in.

## Pages

| Kind | What it is | In the seed |
|---|---|---|
| Subject page | One of the main things the wiki is about. The project names its subject kind, such as service, client or component. | Yes |
| Concept page | An idea several subjects share, explained once | Yes |
| How-to page | The steps to do one task | Yes |
| Saved answer | A good answer to a question, kept as a page | Yes |
| Reference page | A lookup table or list | No, a catalog fix |
| Index and log | The list of pages, and one entry per run. Scripts write both. | Yes |

Each page type has a template. A page is made of:

- **Facts:** one sentence each, citing one source file in a footnote.
- **Open questions:** what the sources do not answer.
- **Contradictions:** two sources that disagree. The page shows both and picks neither.
- **Placeholders:** `[removed: <kind>]` where redaction took a value out.

```
The limit applies per site.[^1]

[^1]: sources/meeting-notes-2026-03-02.md
```

## Timestamps

Sources, pages and logs carry timestamps in one format. The project sets the format, and the pack ships a default.

```json
{ "timestamps": { "format": "YYYY-MM-DD HH:mm" } }
```

- Scripts read the format from `wiki.config.json` and never hard-code one.
- A time pasted from a chat is read in the time zone of the person who pasted it, from their private profile.

## Run steps

```
 add ──► sources ──► ingest ──► pages ──► ask
                                  │
                                check (every step and every commit)
```

| Step | What it does | Who runs it | Agents |
|---|---|---|---|
| Add | A source enters a knowledge area. Patterns redact known formats, an agent reads for names and context, then a gate commits the file or holds it back. | Maintainer | Redaction checker |
| Ingest | The sources that changed since the last ingest become page changes. Only the running ingest may write pages. | Maintainer | Fact finder, page writer, reviewer |
| Ask | Answers a question from the pages with citations, and says when the wiki does not know. A good answer can be saved as a page. | Anyone | Answerer |
| Check | Footnotes, placeholders, front matter, links and timestamps | Script | None |
| Evolve | See "Stages". | Builder | One agent |

Inside ingest:

1. The fact finder pulls cited facts out of the changed sources.
2. The page writer updates pages from those facts.
3. The reviewer agrees or blocks each changed page. A blocked page goes back to the writer.
4. Finish runs the checks, writes the log entry and refuses if a step is missing.
5. The changes go on a branch and reach `main` by pull request.

Open: the pack will offer more than one ingest strategy. Which sources an ingest reads, and how, is not settled.

## Roles

| Role | Does | Commits |
|---|---|---|
| Reader | Reads and asks | Nothing |
| Maintainer | Adds sources and runs ingest | Sources and pages, by pull request |
| Builder | Changes the rules, scripts, skills and agents, and runs evolve | Anything, by pull request |
| Knowledge area owner | Owns one knowledge area's sources and decisions | As a Maintainer |

Each person's answers to the start-up questions (role, time zone, name) stay in a private, Git-ignored profile.

## Catalogs

A catalog holds known fixes. Each fix has its mess signal, its files and its test.

Every catalog lives in the wiki's own repo. A wiki never fetches from the starter pack.

- **Knowledge area catalog:** each knowledge area's own. It lists the fixes that knowledge area uses, and holds any fix only that knowledge area needs.
- **Shared catalog:** sits over several knowledge areas, such as an organization's teams or one team's projects. A fix moves up into it when a second knowledge area needs it.

A fix in the shared catalog has one of three levels:

| Level | Applies to | Who sets it |
|---|---|---|
| Governing | every knowledge area, no opt-out | the owner only |
| Default | every knowledge area, unless a knowledge area opts out with a decision row and a reason. The check lists every opt-out. | evolve suggests it when a fix moves up |
| Optional | only the knowledge areas that list it | evolve or the owner |

## What the pack never assumes

- **A domain.** The project names its subject kind and its page types.
- **A source tool.** Every tool comes in as a catalog fetcher.
- **A time format.** The project sets it.
- **One team.** A wiki can grow to many knowledge areas.

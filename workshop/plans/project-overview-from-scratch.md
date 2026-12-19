---
title: Project overview, written as if built from scratch
status: partly-superseded
owner: Builder
created: 2026-12-16
updated: 2026-12-19
partly_superseded_by: workshop/plans/pack-restructure.md
note: The stage model, scopes, catalogs and evolve replace its starter-pack sections. It becomes pack/PATTERN.md in phase 3.
---

# Plan: a source-grounded wiki run by AI agents

A project overview, written as if the setup were built from scratch. It is for people who want to learn the approach and adapt it to their own project, including product and business analysts who do not write code. It names no client and no vendor.

- **Status marks:** Each section says "Runs today" or "Proposed". Proposed parts are designed and not built.
- **Diagrams:** They render on GitHub and in most Markdown viewers. A one-line summary follows each, for viewers that show code instead.

## Words used in this document

| Term | Meaning |
|---|---|
| Master | The tool where a fact is officially kept, such as a docs workspace |
| Source | A document, chat, ticket or meeting that holds facts |
| Agent | An AI assistant that runs a task on its own, such as writing a page |
| Skill | A saved set of instructions that runs on a command, such as `/ingest` |
| Fetch | Copy one source into the repo and clean it |
| Ingest | Update the wiki pages from the sources that changed |
| Redaction | Remove secrets and personal details from a source |
| Lint | A script that checks pages and files against fixed rules |
| Hook | A small script that runs by itself at a fixed moment, such as when a session starts |
| Harness | The program that runs an agent, such as Claude Code or Codex |
| Guide | A file that says what the wiki covers for one thing, and which sources may be read for it |
| Template | The fixed headings a page of one type must have |
| Engine | The scripts, hooks, skills and rules that any project can copy |
| Starter pack | The engine plus its defaults and setup guideline, copied to start a new wiki |
| Extension point | A slot where a project plugs in its own tool or rule, such as its ticketing system |
| Clone | A copy of the repo on your own computer |
| Pull request | A proposed change that a person reviews before it joins `main` |

## What this is

Status: runs today.

- A wiki that agents compile from sources held in other tools.
- The master stays where it is. The wiki is a readable copy with a footnote on each fact.
- A person fixes a fact in the master. The next fetch and ingest bring the fix into the wiki.
- The rules and decisions live in the repo, so any agent can follow them.

## Goal: a wiki starter pack

Status: the target. Each later section says what runs today.

The aim is a starter pack that a new project copies to set up its own wiki. The aim is not to remove every project detail from this repo.

| Part | What it gives | Examples |
|---|---|---|
| Opinionated defaults | The ways of working every project starts with | How agents talk to users, the ingest method and its scripts, the page-writing rules |
| Setup guideline | The steps to set up a new project | See "Adapt it" |
| Extension points | Slots a project fills with its own tools and rules | Source tools, page types, redaction extras, overrides |

Tools fill roles. The engine names a role, such as the ticketing system, the chat tool or the master. The project names the tool that fills it, such as Linear or Jira.

The pack guides agents. It does not lock a path. Where a rule's shape is unclear at the start, such as what to redact, the pack ships the idea, basic defaults and a watch list. Use tightens the rule later.

The success test is simple. A new project starts from the pack and fills slots. It never changes how the engine works, though it may adjust the engine's wording.

## Principles

Status: runs today.

| Principle | Meaning |
|---|---|
| Sources are master | The wiki is never the place where truth is edited |
| Every fact cites a source | A reader follows a footnote to the file it came from |
| Scripts do mechanics, agents do judgement | A script checks a rule when it can. An agent reads for meaning |
| Rules live in the repo | Nothing important sits in an assistant's private memory |
| Nobody commits on `main` | Work reaches `main` by pull request, and the author never merges it |
| Gates before trust | Redaction, review, lint and a commit guard stand between a source and a page |

## Flow of information

Status: runs today.

Information moves in one loop. A reader who finds a gap fixes the master, and the loop brings the fix back.

```mermaid
flowchart LR
    S["Source tools<br/>docs, chat, tickets, meetings, specs"] -->|fetch, clean, redact| R["Raw sources<br/>in the repo"]
    R -->|ingest| W["Wiki pages<br/>with footnotes"]
    W --> Q["Readers ask<br/>an assistant"]
    Q -->|finds a gap| F["Fix the<br/>master page"]
    F --> S
```

Summary: sources are copied in, turned into pages, read by people, and fixed at the master.

## Fix the master

Status: runs today.

A reader fixes a fact without touching the repo's tools.

1. Ask the assistant to answer from the wiki and to name the source of each fact.
2. Ask for the master page behind a fact. The assistant finds it in the `origin:` line of the source file.
3. Ask the assistant to show the change as before and after.
4. Check the wording and say yes. The assistant edits the master page only after the yes.
5. Tell a Power user. They refresh the wiki, and the fix appears once the pull request merges.

## Users

Status: runs today.

People start as readers and move up when they need more. Each level adds tooling. The level is asked for at the start of a session. The commit guard refuses a commit that the level may not make.

| Level | Does | Needs |
|---|---|---|
| Reader | Reads the wiki, finds a gap, fixes the master page | An AI chat connected to the repo (GitHub) and to the master tool (for example Notion) |
| Contributor | Also adds sources that do not come from the master, by pull request | An agent harness and a clone |
| Power user | Keeps the wiki current by running fetch and ingest | An agent harness and a clone |
| Builder | Improves the rules, scripts, skills and agents | An agent harness, a clone and knowledge of `AGENTS.md` |

- **Local copy:** A Reader or Contributor may keep a private, current copy by running ingest on their own clone. It commits nothing.

## Citations and redaction

Status: runs today.

Every fact has a footnote that names one source file. Redaction replaces sensitive values with a labelled placeholder, so a reader can see that something was removed.

```
The limit is applied per site.[^1]

[^1]: <repo-name>/<path-to-source-file>
```

| Removed | Replaced with |
|---|---|
| Passcodes and passwords | `[removed: passcode]` |
| Meeting join links | `[removed: meeting link]` |
| Personal emails, phone numbers, addresses | `[removed: personal detail]` |
| Device serials, account and site IDs | `[removed: serial]`, `[removed: site id]` |
| API keys, tokens, signed URLs | `[removed: secret]` |

## Page types

Status: proposed. Today the types are fixed in the scripts.

A wiki holds more than one kind of page. Each kind is a page type with its own folder and template. The config lists them, and the engine loops over the list.

| Page type | Folder | Template holds |
|---|---|---|
| Entity, the main kind of thing the wiki is about | `pages/<your-entity-type>/`, for example `pages/vendors/` | What it is, capabilities, contradictions, open questions |
| Concept | `pages/concepts/` | An idea that several entities share |
| Incident | `pages/incidents/` | Timeline, cause, status, follow-ups |

A new project names its own types. Scripts that run on every page, such as footnote and redaction checks, need no type list.

## Fetch pipeline

Status: runs today.

Fetch brings one source into the repo. A source reaches `main` only after two redaction passes and a gate.

```mermaid
flowchart TB
    A["Fetcher agent<br/>pulls one item"] --> B["Redaction pass 1<br/>patterns find known formats"]
    B --> C["Redaction pass 2<br/>an agent reads for names and context"]
    C --> D{"Gate<br/>lint passes?"}
    D -- yes --> E["Commit the cleaned file"]
    D -- no --> F["Hold the file<br/>and report why"]
```

Summary: pull, clean twice, then commit or hold.

## Ingest pipeline

Status: runs today.

Ingest turns changed sources into pages. A lock means only the running ingest may change pages. A page written any other way is refused, so it cannot skip the review. Ingest reads only the sources on a guide's allow list, and a thing with no guide is not ingested.

```mermaid
flowchart TB
    A["Start run<br/>takes the page lock"] --> B["Source analyzer<br/>facts with citations"]
    B --> C["Page writer<br/>updates pages from cited facts"]
    C --> D{"Reviewer<br/>agrees?"}
    D -- no --> C
    D -- yes --> E["Clean-up checks<br/>history and long-sentence checks"]
    E --> F["Gaps list and digest"]
    F --> G["Finish<br/>lint, then refuses if a step is missing"]
    G --> H["Commit on a branch<br/>and a pull request"]
```

Summary: analyze, write, review, clean up, record gaps, finish, then a pull request.

- **Out of order:** Each step is recorded, and finish refuses until the earlier steps are recorded.
- **Reader or Contributor:** Finish writes the pages and commits nothing.
- **Roles:** The analyzer pulls facts out of changed sources. The writer updates pages. The reviewer agrees or blocks each changed page.
- **Clean-up checks:** One looks for pages that read like a diary and not like today's status. The other flags long chained sentences.
- **Gaps and digest:** The gaps list holds questions the sources cannot answer. The digest summarizes what changed and what needs a person's decision.

### Risk levels

A reviewer sorts each change by risk. This is what a person checks in the pull request.

| Level | Applies to | What happens |
|---|---|---|
| Auto | Typos, formatting, links | Applied, then logged |
| Auto + tell | Team members' fact changes that agree with other sources | Applied, then listed in the digest |
| Discussion needed | Client fact changes, contradictions, deletions | Applied by default, then listed in the digest for a person to decide |

## Layers and folders

Status: proposed. Today the project parts sit in the same folders as the engine.

The repo has an engine, a project layer and an optional override file. The engine is what a new project copies. The project layer holds everything specific to one project.

```mermaid
flowchart TB
    E["Engine<br/>scripts, hooks, generic skills and agents,<br/>writing style as the default"]
    P["Project layer<br/>config, sources, guides, project decisions"]
    O["Overrides, optional<br/>a user's own rules"]
    E --> P --> O
```

Summary: the engine is the base, the project adds its own parts, and a user may override rules last.

```
AGENTS.md                     rules for any agent
CLAUDE.md                     one line that points to AGENTS.md
architectural-decisions.md    how agents and scripts work
.agents/
  skills/                     commands, each tagged engine or project
  agents/                     subagents, each tagged the same way
  hooks/                      automatic checks
  plans/status.md             open work only
wiki/
  schema/                     writing rules and page templates
  scripts/                    lint, ingest, guard and helpers
  content-decisions.md        how pages are written
  log.md                      a dated record of each run
  pages/                      generated pages, one folder per page type
  _meta/                      indexes, the gaps list and digests
project/
  config.json                 page types, source patterns, keywords, limits
  overrides.md                optional rules from the user
  decisions.md                project-specific decisions
  raw/                        fetched sources
  guides/                     one guide per thing the wiki covers
  sources.json                what may be fetched, and from where
```

- **Overrides:** If a rule in `overrides.md` conflicts with the engine's rule, the override wins.

## Where a decision goes

Status: the architecture and content files run today. The project file and the question are proposed.

A decision is a rule the team chose on purpose, with its reason. The repo keeps decisions in separate files by kind, so each one is easy to find. Each decision is one short entry: the choice, then its reason.

| File | Holds | Example |
|---|---|---|
| `architectural-decisions.md` | How agents and scripts work | "Nobody commits on `main`" |
| `content-decisions.md` | How pages are written | "A page states today's status, not a diary" |
| `project/decisions.md` | Rules only this project needs | "Our docs workspace is the master" |

To pick the file, ask whether another project would copy the rule.

```mermaid
flowchart TB
    Q1{"Would another project<br/>copy this rule?"} -->|no| P["project/decisions.md"]
    Q1 -->|yes| Q2{"Is it about how agents<br/>and scripts work?"}
    Q2 -->|yes| A["architectural-decisions.md"]
    Q2 -->|no| C["content-decisions.md<br/>how pages are written"]
```

Summary: a rule only this project needs goes in the project file. A shared rule goes in the architecture file if it is about agents, and in the content file if it is about page writing.

- **Open work** goes in `status.md`. It is not a decision, because it will not be true after the work merges.
- **Source facts** go in the wiki or a guide, never in a decision file.

## Correction loop

Status: runs today.

When a person corrects an agent, the agent runs every step in the list and says so.

1. **Judge:** Is it new, or a repeat of a rule? Name the rule.
2. **Fix:** Correct what was pointed at, and look for the same fault elsewhere.
3. **Enforce:** For a repeat, propose a script or rule that catches it. For a new rule, write it where it belongs.
4. **Record:** Put a setup decision, a content decision or a follow-up in its file.

## Checks

Status: runs today.

Each check catches a different failure at a different time.

| Check | When | Catches |
|---|---|---|
| Session-start hook | Start of a session | Loads the status and the decision topics, so the agent cannot miss them |
| Page lock | Any page write | A page written outside an ingest run |
| Redaction | Fetch and lint | Personal details and secrets in sources |
| Reviewer gate | End of ingest | Pages that break the rules, lose a fact, or contradict a content decision |
| Lint | Fetch, ingest finish, commit and after a push | Broken footnotes, headings, links and names |
| Commit guard | Every commit | A commit on `main`, a commit the user's level may not make, and staged files that fail lint |
| Trim commands | Before a merge to `main` | Finished lines left in the status file, and decision files that grew too long |

- **Counts:** A plan check blocks a number of pages, rows or items written into a plan, because it goes stale.

## Portability

Status: proposed. Today the setup runs on one main harness and one second one.

Real files live in a harness-neutral folder, and each harness reads them its own way. The context file is the file an agent reads first for its instructions. Codex, Gemini CLI and Pi are other harnesses. The Codex and Gemini rows come from their documentation and are not tested in this repo.

| Harness | Skills | Context file |
|---|---|---|
| Claude Code | Through a link to `.agents/skills/` | `CLAUDE.md` |
| Codex | `.agents/skills/` | `AGENTS.md` |
| Gemini CLI | `.agents/skills/` or its own folder | `GEMINI.md` |
| Pi | `.agents/skills/`, and it needs an add-on for subagents | `AGENTS.md` or `CLAUDE.md` |

- **Overrides:** One line in `AGENTS.md` tells every harness to read `project/overrides.md`. A Claude hook injects it earlier as an extra.
- **Watch-outs:** A file `.agents/portability.md` collects what breaks outside the first harness. Hooks, permission lists, model names and tool names are known cases.

## Build order

Build in this order. Each phase is usable when it is done.

| Phase | Build | Done when |
|---|---|---|
| Foundation | Repo, `AGENTS.md`, `status.md`, decision files, and a guard that blocks commits on `main` | A session starts by reading status and decisions, and a commit on `main` is refused |
| Sources | `sources.json`, fetch with two redaction passes | One item lands in `project/raw/` with no personal details |
| Pages | Writing rules, templates, page types in config | Lint passes on a hand-written page |
| Pipeline | Ingest with lock, analyzer, writer, reviewer, clean-up | One source becomes cited pages through a pull request |
| Readers | A README entry for chat readers and the fix loop | A reader finds a gap and fixes the master without the repo's tools |
| Extension | Overrides, more page types, a second harness | A second project runs on a copy of the engine |

## Adapt it

1. Name what your wiki is about, and list its page types.
2. List the source tools and what may be fetched from each.
3. Write `project/config.json` with the types, source patterns and limits.
4. Write the first rules in `AGENTS.md`, and keep your own in `project/overrides.md`.
5. Run one source end to end, then fix what the reviewer and lint report.

## Open questions

- **Copy or share the engine:** A template repo is the simpler start. A shared package needs versioning and an update path.
- **Agent labels:** Whether every harness accepts the extra label added to each agent file is not checked.
- **Hooks outside the first harness:** Not checked. The portability file records each finding.
- **Several sources, no single master:** `master` in `project/config.json` is one optional name. A project with more than one source of truth, or none, is not covered. The checks that use it (README wording, contributor commits) switch off when it is empty. They cannot name more than one master.
- **Priority when sources disagree:** "Master" says where to fix a fact. "Priority" says whose claim a page shows when sources contradict. They are different settings. One ordered list of origins could carry both, with a master flag on some.
- **Date against rank:** A later message can reverse an earlier statement, so rank alone is wrong. Whether a source `date` means last edited or fetch day is not checked, and a script cannot judge whether a newer text reverses an older one. A possible rule: the newer claim wins when it clearly reverses, a stale master gets a `notion-fix` style gap, and ties or unclear cases go to "Discussion needed".

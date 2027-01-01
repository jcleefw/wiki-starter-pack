---
title: Front matter is read first
topic: Direction
stage: decided
tags: [front-matter, pages, summary, lookup, query]
rule: none
summary: A page starts with front matter so a reader, an agent or a script gets its facts without opening the body. It gives a quick summary, a quick lookup and a way to query many files at once.
---

# Front matter is read first

**Summary.** Front matter is the block of `key: value` lines at the top of a file, between two `---` lines. It holds a file's facts in a fixed place. A reader gets a quick summary from `summary`. A script looks up one fact, such as when a source was added, without parsing the text. A search over many files reads one field from each and skips the bodies. It is for quick lookup and querying. It is not a set of fields that a check enforces on every page.

## The sources

| Term | Meaning |
|---|---|
| Front matter | The `key: value` lines at the top of a file, between two `---` lines |
| Page | A wiki page. A decision says it starts with `title`, `summary`, `created` and `updated`. |
| Source | A file a team brings into the wiki. A Markdown source holds its added time and origin in its own front matter. |
| Story | A file in `learnings/`. Its front matter holds `title`, `topic`, `stage`, `tags`, `rule` and `summary`. |

## Cases

- **Picking a story without reading it.** The story index says an agent reads a story's front matter to choose a story. The one-line `summary` carries what the story is about, and `topic`, `stage` and `rule` sort it. Each story still keeps its full summary paragraph in the body.
- **A lookup that skips the text.** `add` writes `added` and `origin` into a Markdown source's front matter. `check` reads `added` back and tests it against the date format. It never parses the body for it.
- **A file that cannot hold the fields.** A source that cannot hold front matter has no place for its fields. `add` writes them in a table in `ADDED.md`, so the same lookup still works.
- **A query across every story.** `story-check` reads the front matter of each story and reports one with a missing key, a topic outside the three, or a stage outside the three. A story with no block at all is an error on its own.
- **A body that starts later than it looks.** A footnote line number counts the front matter lines above the body. `add` also moves every redaction hit down by the lines it adds. Not recorded: a wrong number that came from forgetting this.
- **Fields a page needs.** A decision says every page starts with `title`, `summary`, `created` and `updated`. The pack's `check` does not read `title` or `summary`, so the decision's first reason, that `check` reads them, did not hold and was cut from the row. Not recorded: a query that used `updated` or `created`.

## What we tried

- Fields in a fixed place at the top of every page, story and source.
- A small `key: value` reader in one shared helper, with an error when a block is not closed.
- A table file for sources that cannot hold front matter.
- A check on stories that each of the six keys is present and holds an allowed value.

## Why

An agent has a small window and a wiki has many files. Opening every body to find which one matters costs the window and gives no answer a script can trust. A few lines at the top let a reader decide whether to open a file, and let a script ask one question of every file. Putting the fields in one shape makes the same reader work everywhere.

A field nothing reads is clutter, and a reason that says a check reads it is wrong when none does. So a field earns its place by a reader.

## What to do

1. Start every page, story and Markdown source with front matter.
2. Put a one-line `summary` in it, so a reader can skip the body.
3. Add a field because a script, an agent or a search reads it. A decision requires `created` and `updated` on every page, and nothing reads them yet.
4. Use one shape for a field's value, so a script can compare values across files.
5. Keep a file's full text in the body. The front matter is the index card, not the record.
6. Before a decision says a check reads a field, read the check.

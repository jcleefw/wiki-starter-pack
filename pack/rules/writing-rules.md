# Writing rules

How pages are written. The page writer follows these rules and the reviewer checks them. They are the only copy: agents and templates point to a section here and never repeat its text. A knowledge area's own writing rules sit in its `decisions.md` and add to these.

## Page kinds and templates

Each page kind has a template in `rules/templates/`. The template sets the page's sections and front matter, and the page keeps them.

| Kind | Folder | Template |
|---|---|---|
| Subject | `pages/subjects/` | `subject.md` |
| Concept | `pages/concepts/` | `concept.md` |
| How-to | `pages/how-to/` | `how-to.md` |
| Saved answer | `pages/answers/` | `saved-answer.md` |

A file name is the page's topic in lowercase words joined by dashes, such as `rate-limits.md`.

## Front matter

Every page starts with three fields. `check.mjs` requires them, and `index.md` shows the title and summary of each page.

| Field | Holds |
|---|---|
| `title` | The page's topic, in plain words |
| `updated` | The start time of the ingest that last changed the page |
| `summary` | One line that says what the page answers. It changes when the page's facts change. |

The page kind is the folder, and the sources are the footnotes, so neither is a field.

## Facts

A fact is one sentence that a source states.

- **One fact, one footnote.** Each fact cites the one file it came from. {#ONE_FACT_ONE_FOOTNOTE}
- **Today's status, not a diary.** A page states what is true now. A newer fact replaces the older one, and the page never lists what changed when. {#NO_DIARY_PAGE}
- **Moving dates are progress.** A moved date or status is progress, not a contradiction. The page keeps the latest commitment only. {#MOVING_DATES}
- **A newer source settles only when it says so.** It replaces an older fact when it says it changes it: a decision, a correction, or "not X but Y". The page keeps the newer fact only. {#NEWER_SETTLES}
- **Contradictions.** Two sources that disagree, where neither says it changes the other, are shown side by side, each with its footnote, whatever their dates. The page picks neither and lists the conflict under Open questions. {#CONTRADICTIONS_SIDE_BY_SIDE}
- **No hanging statement.** A sentence that introduces what follows says what it is, so it reads whole on its own. Write "Two sources disagree on the timeout, each with its reason", never "Two sources disagree on the timeout." {#NO_HANGING_STATEMENT}
- **Nothing from outside.** A fact comes from a source file, never from general knowledge or a guess. {#NOTHING_FROM_OUTSIDE}
- **No guessed pronouns.** Name the person, or write "they". Use another pronoun only when a source or the wiki's people background gives it. {#NO_GUESSED_PRONOUN}

## Footnotes

A footnote is the cited file's path from the knowledge area folder, and nothing else: no title, date or link.

```
The limit applies per site.[^1]

[^1]: sources/meeting-notes.md
```

- A page cites files in `sources/`.
- A saved answer cites the pages it drew from, such as `pages/subjects/api.md`.
- Dates go in the sentence, and only on decisions, commitments and the date a question was asked. The fact finder gives each fact its kind. A statement has no date, and never names its meeting by position, such as "the meeting before". {#DATES_ONLY_ON_DECISIONS}

## Open questions

- **A question stays a question.** A point that is unclear and already an open question is not also written as a fact. It stays a question until a source answers it. {#QUESTION_STAYS}
- **Answered questions leave.** When a source answers an open question, the answer becomes a fact and the question is removed. {#ANSWERED_LEAVE}

## Tables

- **No overlapping tables.** A page never holds two tables on the same rows. Extend the existing table instead. {#NO_OVERLAP_TABLES}
- A table compares things. A list of four items or fewer stays a list. {#TABLE_COMPARES}

## Style

- **Short sentences, condition first:** "If the sandbox resets, the keys change." {#SHORT_SENTENCES}
- **A comment sits next to its fact,** never in a section of its own. {#COMMENT_NEXT_TO_FACT}
- **Lead-ins only when needed.** A section gets a one-sentence lead-in only when its facts are unclear without one. {#LEAD_INS_WHEN_NEEDED}
- **Placeholders stay.** A `[removed: <kind>]` from a source is copied as it is, never filled in or guessed. {#PLACEHOLDER_KEEP}

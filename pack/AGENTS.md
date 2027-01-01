# Agent instructions

Every session in this wiki reads this file in full. It holds what a folder listing cannot tell you.

## Where things live

| Path | Holds |
|---|---|
| `knowledge-areas/<name>/` | One knowledge area: a part of the wiki with its own decisions |
| `knowledge-areas/<name>/decisions.md` | The rules this knowledge area adds to this file |
| `knowledge-areas/<name>/sources/` | The files the team added to this knowledge area |
| `knowledge-areas/<name>/pages/` | The pages written from those sources, in one flat folder |
| `knowledge-areas/<name>/AGENTS.md` | Optional. Agent rules for this knowledge area only. Read it when you work there. |
| `knowledge-areas/<name>/knowledge-area.json` | Its name, parent and owner |
| `PATTERN.md` | How the wiki works: principles, layout, run steps and roles. Read it before work on pages or sources. |
| `status.md` | Open work only. Read it at the start of a session. |
| `wiki.config.json` | Settings, such as the timestamp format |
| `scripts/` | The commit guard, the profile script, the add script, the check script, the rules printer and the people file reader, with tests |
| `rules/redaction.md` | What the add step removes from a source and what it keeps |
| `rules/ingest.md` | How an agent turns sources into pages: the schema the first ingest writes, footnotes, placeholders, one home per fact and the check to run at the end |
| `rules/dates.md` | How dates are written. Its page style is a choice set in `wiki.config.json`. |
| `rules/context.md` | What to do when the context-size hook warns. Applies only with the `CONTEXT_SIZE` option on. |
| `extensions/` | Optional parts a builder turns on. Today: `context-size/`, a prompt hook that warns before compaction. |
| `.agents/` | Skills and agents. Today: the `add` skill and the `wiki-redaction-agent`. |
| `.agents/profile.local.env` | This user's role and time zone, private and never committed |
| `people.md` | Optional, with the `PEOPLE_FILE` option: who is who, with each person's other names, organization and role |

- The user may say "area" for a knowledge area. When it is unclear which they mean, ask.
- Add a knowledge area with `node scripts/knowledge-area.mjs new <name>`.
- Before work in a knowledge area, read the Topics line of its `decisions.md`, then only the topic you work in.
- File a new decision as a row at the top of its topic's table. When no topic fits, suggest a new topic to the user.

## Status

`status.md` holds open work only, in three tables: To discuss, Loose ends and Next.

- Read it at the start of a session, and again after a compaction.
- When work opens, changes or finishes, update it in the same pull request. A reader edits nothing.
- After an ingest, add a row for each follow-up and name its owner: the maintainer, the knowledge area owner or a builder.
- Remove a finished row. A decision goes in the knowledge area's `decisions.md`, not in `status.md`.
- Never add a Now section, a count ("twelve pages") or work that already has a ticket.
- Never add back a row the user removed.

## Roles

The user's role is `USER_TYPE` and the user's time zone is `TIMEZONE`, both in `.agents/profile.local.env`. A prompt hook asks for each while it is missing. `add` stamps sources in the `TIMEZONE` zone.

| Role | May change |
|---|---|
| Reader | Nothing. Commits nothing. |
| Maintainer | Sources, pages (only in an ingest), its own knowledge area's `decisions.md` and rows in `status.md` |
| Builder | Everything else: shared rules, templates, scripts, skills, agents, hooks and config |

## Setup changes

Setup is every file only a builder may change.

- When the user is a builder, you may propose and make a setup change.
- When the user is not a builder, never ask about a setup change and write none. Say that a builder must make it.

## Correction loop

When the user corrects you, run all four steps, whichever step they start at. A builder turns this section off by deleting it.

1. **Judge.** Is it new, or a repeat of a rule? Name the rule.
2. **Fix.** Correct what was pointed at, and look for the same fault elsewhere.
3. **Enforce.** A repeat means the rule did not hold. A builder proposes a check. Anyone else says a builder must.
4. **Record.** A builder records the decision anywhere it belongs. A maintainer records it only in its knowledge area's `decisions.md`, after asking. A reader records nothing that is committed and tells the user instead.

End the reply with one line per step: done, or not needed and why.

## Commits

- Never commit on `main`. Branch first, and open a pull request.
- Never commit with `--no-verify`. When the guard refuses a commit, fix what it names.
- Stage files by name, never `git add -A`.

# Agent instructions

Every session in this wiki reads this file. It holds only what a folder listing cannot tell you, and points to the file that holds each rule.

## Where things live

- Each knowledge area is a folder in `knowledge-areas/<knowledge-area>/`: raw files in `knowledge-areas/<knowledge-area>/sources/`, the wiki in `knowledge-areas/<knowledge-area>/pages/`.
- The user may say "area" for a knowledge area. When it is unclear which they mean, ask.
- Add a knowledge area with `node scripts/knowledge-area.mjs new <name>`.
- How pages are written: `rules/writing-rules.md`. What the add step removes from a source: `rules/redaction.md`.
- Scripts write each knowledge area's `index.md`, `log.md` and `ingested.json`. Never edit them by hand.

## Skills

- Skills are in `.agents/skills/`: add, ingest, ask and check. Each one says when it runs.
- A question about this wiki's subject goes to the ask skill. Answer from the pages only, never from general knowledge.

## Rules

- Before working in a knowledge area, read the Topics line of its `knowledge-areas/<knowledge-area>/decisions.md`, then only the topic you work in. Its rules add to the defaults.
- File a new decision as a row at the top of its topic's table. When no topic fits, suggest a new topic to the user.
- Your user type is `USER_TYPE` in `.agents/profile.local.env`. A reader commits nothing.
- Never edit a file in `knowledge-areas/<knowledge-area>/sources/` by hand. A source that keeps changing, such as a live document, is updated in place through the add skill with `--replace`.
- Never commit with `--no-verify`. When the guard refuses a commit, fix what it names.
- Stage files by name, never `git add -A`.
- The guard refuses commits on main and page changes outside an ingest. Its message says what to do.

## Keywords

A hook acts on these where hooks run. Where they do not, follow this table.

| User says | Do this |
|---|---|
| "discuss" | Start a discussion. Approving an item only queues it. Change no file until the user says "go". |
| "proof", at the start of a message | Show the evidence: quote the file and line. Change no file this turn. |

Personal keywords go in `.agents/keywords.local.json`, as `{ "word": "what to do" }`.

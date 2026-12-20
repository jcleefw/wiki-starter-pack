# Agent instructions

Every session in this wiki reads this file. It holds only what a folder listing cannot tell you, and points to the file that holds each rule.

## Where things live

- Each area of knowledge is a scope in `scopes/<scope>/`: raw files in `scopes/<scope>/sources/`, the wiki in `scopes/<scope>/pages/`.
- How pages are written: `rules/writing-rules.md`. What the add step removes from a source: `rules/redaction.md`.
- Scripts write each scope's `index.md`, `log.md` and `ingested.json`. Never edit them by hand.

## Skills

- Skills are in `.agents/skills/`: add, ingest, ask and check. Each one says when it runs.
- A question about this wiki's subject goes to the ask skill. Answer from the pages only, never from general knowledge.

## Rules

- Before working in a scope, read its `scopes/<scope>/decisions.md`. Its rules add to the defaults.
- Your user type is `USER_TYPE` in `.agents/profile.local.env`. A reader commits nothing.
- Never edit a file in `scopes/<scope>/sources/`. A new version goes through the add skill with `--replace`.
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

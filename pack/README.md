# Team wiki

This repo is a wiki that agents write from the files your team adds. Each fact on a page links to the file it came from. You add files, ask questions and read pages. Agents write the pages, and scripts check them.

You work with it through an agent session, such as Claude Code, opened in this folder. You ask in plain words, and the agent runs the right step.

## Set up your copy

Do this once, after you clone the repo.

1. Install Node.js 20 or later and git.
2. Turn on the commit guard: `node scripts/guard.mjs install`.
3. Open an agent session in the repo folder.
4. Answer the start-up questions the agent asks: your time zone, your role and the name you want to be called.

Your answers stay in `.agents/profile.local.env` on your machine. Git never sees that file. To change an answer later, run `node scripts/profile.mjs set <KEY> <value>`, for example `node scripts/profile.mjs set USER_TYPE maintainer`.

## Roles

Your role sets what you may commit.

| Role | What you do |
|---|---|
| Reader | Ask questions and read pages. You commit nothing. |
| Maintainer | Add sources and run ingests, by pull request. |
| Knowledge area owner | Decide the rules for your knowledge area. |
| Builder | Change the wiki's setup: rules, scripts, skills and agents. |

## Knowledge areas

The wiki is split into knowledge areas: a team, an epic or the whole wiki. Each one is a folder in `knowledge-areas/` with its own sources, pages and decisions.

| In a knowledge area | Holds |
|---|---|
| `sources/` | The files your team added, as they were added. |
| `pages/` | The pages agents wrote from those files. |
| `index.md` | Every page, with a one-line summary. |
| `decisions.md` | Rules this knowledge area adds to the defaults. |

To add a knowledge area, ask the agent, or run `node scripts/knowledge-area.mjs new <name>`. Then commit the files it lists, on a branch.

## Everyday tasks

Ask the agent in plain words. Each task is a skill the agent follows.

| You say | What happens |
|---|---|
| "add notes/meeting.md" | The file is copied into `sources/`, private details are removed, and it is committed on a branch. |
| "ingest" | Agents turn the new and changed sources into pages. A reviewer agent and the checks pass them before a commit. |
| "what did we decide about X?" | An agent answers from the pages only, with links to the sources. It also says what the wiki does not know. |
| "check" | The checks run, and the agent explains each problem in plain words. |

Every change reaches `main` by pull request. The guard refuses a commit on `main`, so the agent works on a branch.

## Add a source

`add` takes a text file: Markdown, plain text, CSV or JSON. Binary files, such as PDF or Word, are not supported yet. Copy the text into a file first.

1. Save the file anywhere on your machine.
2. Ask the agent: "add <path>". Name the knowledge area if the wiki has more than one.
3. Tell the agent where the file came from, such as a link, if you know it.
4. Read the report. It says what was removed, by kind, never the values.

By default a source does not change after it is added. A source that keeps changing, such as a live document like a page in an online docs tool, is updated in place: add it again, and the agent replaces the old copy after asking you. The next ingest reads the change.

## Held sources

The add step holds a file back when it looks unsafe, such as one full of personal details, or useless, or when the agent is unsure. A held file is moved to `knowledge-areas/<knowledge-area>/held/`, and its reason is written in `held/HELD.md`. Git ignores that folder, so a held file is never committed.

When the report says a file was held, choose one:

- **Fix it:** edit your original file to remove what the reason names, then add it again.
- **Leave it out:** delete the copy in `held/` and its line in `HELD.md`.

If files are held often, ask the wiki's Builder for help. Holds should be rare. `node scripts/check.mjs` warns `HELD_GROWING` when a knowledge area's `held/` reaches `sources.heldWarnAt` in `wiki.config.json`, 5 by default.

## Ask a question

Ask the agent your question in plain words. The answer cites the source files, and it lists what is not in the wiki.

A good answer can be saved as a page in `pages/answers/`. The agent offers this, and saving goes through the same review and checks as an ingest. A Reader cannot save answers.

## When the guard refuses a commit

The guard runs before every commit. Its message names the problem and what to do. Fix what it names and commit again. Never skip it with `--no-verify`.

## Learn more

- How the wiki works and why: `PATTERN.md`.
- How pages are written: `rules/writing-rules.md`.
- What the add step removes: `rules/redaction.md`.
- The settings for this wiki, such as the timestamp format: `wiki.config.json`.

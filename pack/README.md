# Team wiki

This repo is the start of a team's client-project wiki. Every fact in it should trace to its source, and nothing in it should be unsafe to share. Today it holds the knowledge area folders, the roles, the commit guard and `status.md`. You can add sources today. The steps that write `pages/` and answer questions (ingest, ask and check) arrive in later parts of the starter pack. [PATTERN.md](PATTERN.md) describes the whole model.

You work with it through an agent session, such as Claude Code, opened in this folder.

## Set up your copy

Do this once, after you clone the repo.

1. Install Node.js 20 or later and git.
2. Turn on the commit guard: `node scripts/guard.mjs install`.
3. Open an agent session in the repo folder.
4. Answer the start-up questions the agent asks: your role and your time zone.

Your answer stays in `.agents/profile.local.env` on your machine. Git never sees that file. To change it later, run `node scripts/profile.mjs set USER_TYPE <role>` or `node scripts/profile.mjs set TIMEZONE <zone>`. A number works for the role: 1 reader, 2 maintainer, 3 builder. A zone is a name such as `Australia/Sydney`.

## Roles

Your role sets what you may commit.

| Role | What you do |
|---|---|
| Reader | Ask questions and read. You commit nothing. |
| Maintainer | Add sources and run ingests, record decisions in your knowledge area, and add status rows for follow-ups, all by pull request. |
| Builder | Change the wiki's setup: rules, scripts, skills, agents, hooks and config, by pull request. |

An agent never asks you about a setup change unless you are a builder. It tells you a builder must make it.

## Knowledge areas

The wiki is split into knowledge areas, such as a team, an epic or the whole project. Each one is a folder in `knowledge-areas/`.

| In a knowledge area | Holds |
|---|---|
| `knowledge-area.json` | Its name, parent and owner |
| `sources/` | The files your team adds, as they were added. Empty at the start. |
| `pages/` | The pages written from those sources, in one flat folder. Empty at the start. |
| `decisions.md` | Rules this knowledge area adds to the defaults |
| `AGENTS.md` and `CLAUDE.md` | Rules for agents that work only in this knowledge area. The first ingest writes its page schema here. The first knowledge area has an example. |

To add a knowledge area, run `node scripts/knowledge-area.mjs new <name>`. It lists the files it wrote. Commit them on a branch.

To check a wiki's sources and page footnotes, run `node scripts/check.mjs`. It reports a bad `[removed: <kind>]` placeholder and a source with a missing or stale row in `ADDED.md`, and an added time that does not match `timestamps.format`. It also checks that each page footnote cites a source path that exists and that every footnote is defined and used. It changes nothing and exits 1 on a problem.

## Add a source

A maintainer adds a text file to a knowledge area. Say "add <file>" in an agent session.

1. The agent copies the file into the knowledge area's `sources/` and replaces keys, passwords, emails and phone numbers with `[removed: <kind>]`.
2. A second agent reads the copy for private details a pattern cannot see, such as a home address or a complaint, and removes them.
3. The file is committed on a branch, or it is held back in the Git-ignored `held/` folder with a reason. You decide what happens to a held file.
4. Open a pull request for the branch. Binary files are not supported yet.

What counts as private is in [rules/redaction.md](rules/redaction.md). A knowledge area's own redaction rules go in its `decisions.md`.

## Pick the rule options

Some rules are a team's choice. A rules file lists them in an Options table, and a builder turns them on in `wiki.config.json`, once per wiki:

```json
"rules": { "on": ["WIKI_PRIVATE", "DATE_STATUS"] }
```

- **Who reads the wiki:** a wiki is private, so `WIKI_PRIVATE` is on from the start. For a wiki anyone may read, a builder swaps it for `WIKI_PUBLIC`, from [rules/redaction.md](rules/redaction.md). Names stay either way: a public wiki removes every contact detail, work ones too.
- **Required before the first ingest:** `DATE_STATUS` or `DATE_DIARY`, from [rules/dates.md](rules/dates.md).
- **Host lists:** `KEEP_WORK_EMAILS` reads `redaction.workEmailDomains`, and `REDACT_INTERNAL_LINK` reads `redaction.internalHosts`. Each list is host names, such as `example.com`, and covers their subdomains. An internal host may carry a path, such as `github.com/example-org`, when the host itself is public.
- The guard refuses a commit where options clash, or where an option is on without the one it builds on.

## Keep a people file

A people file says who is who. It is optional: turn on `PEOPLE_FILE` in `rules.on`, then write one table in `people.md` and commit it.

```markdown
| Name | Also known as | Organization | Role |
|---|---|---|---|
| Jane Doe | Jane, JD | Example Co | support lead |
```

- Names stay in every wiki, public or private, so the file reveals nothing the sources do not.
- When the add step meets someone the file does not list, it names them. A builder adds the person.
- The file holds no contacts. The guard refuses a commit where `people.md` holds an email or a run of 5 or more digits, such as a phone or an ID.

## Watch the context size

The context-size hook is optional. It prints the agent's context size on every prompt, and warns the agent to wrap up before compaction. A builder turns it on by adding `CONTEXT_SIZE` to `rules.on`. The warning cites [rules/context.md](rules/context.md).

- **Sizes:** the first warning comes at `contextSize.warnAt` tokens and one more at every `contextSize.step`. They are 180000 and 30000, which suit a window of about 200K. For a model with a smaller window, set smaller numbers, such as 24000 and 4000 for a 32K window.
- **Override:** the environment variables `CONTEXT_WARN_TOKENS` and `CONTEXT_STEP_TOKENS` beat the config, for one machine.
- **Break point:** a message that starts with "go" also reminds the agent to write the handoff into `status.md` before the work.
- **Claude Code only:** the hook reads Claude Code's transcript. In another harness it prints nothing.
- **Report:** `node extensions/context-size/context-size.mjs --report` lists the warnings an agent ignored.

## Track open work

`status.md` lists the work that is still open, in three tables: To discuss, Loose ends and Next. It holds no finished work and no Now section.

1. Read `status.md` at the start of a session. The agent does the same.
2. When you open, change or finish work, update the matching row in the same pull request. A reader edits nothing.
3. After you add a source, add a row for each follow-up and name its owner: you, the knowledge area owner or a builder.
4. Remove a row when its work is done. Record a decision in your knowledge area's `decisions.md`.
5. Leave out work that already has a ticket, and leave out counts. Link to the list instead.

## Change something

1. Create a branch: `git switch -c <name>`.
2. Make your change and commit it.
3. Open a pull request.

The guard refuses a commit on `main`, and every commit for a reader. Its message names the problem. Never skip it with `--no-verify`. It also prints a warning, never a refusal, for each line of `status.md` that looks finished or names something with no meaning on the line.

## Run the tests

```sh
node --test scripts/test/ extensions/context-size/test/
```

# Team wiki

This repo is the start of a team's client-project wiki. Every fact in it should trace to its source, and nothing in it should be unsafe to share. Today it holds the folders, the roles and the commit guard. Sources and pages arrive in later parts of the starter pack.

You work with it through an agent session, such as Claude Code, opened in this folder.

## Set up your copy

Do this once, after you clone the repo.

1. Install Node.js 20 or later and git.
2. Turn on the commit guard: `node scripts/guard.mjs install`.
3. Open an agent session in the repo folder.
4. Answer the start-up question the agent asks: your role.

Your answer stays in `.agents/profile.local.env` on your machine. Git never sees that file. To change it later, run `node scripts/profile.mjs set USER_TYPE <role>`. A number works too: 1 reader, 2 maintainer, 3 builder.

## Roles

Your role sets what you may commit.

| Role | What you do |
|---|---|
| Reader | Ask questions and read. You commit nothing. |
| Maintainer | Add sources and run ingests, and record decisions in your knowledge area, all by pull request. |
| Builder | Change the wiki's setup: rules, scripts, skills, agents, hooks and config, by pull request. |

An agent never asks you about a setup change unless you are a builder. It tells you a builder must make it.

## Knowledge areas

The wiki is split into knowledge areas, such as a team, an epic or the whole project. Each one is a folder in `knowledge-areas/`.

| In a knowledge area | Holds |
|---|---|
| `knowledge-area.json` | Its name, parent and owner |
| `decisions.md` | Rules this knowledge area adds to the defaults |

To add a knowledge area, run `node scripts/knowledge-area.mjs new <name>`. It lists the files it wrote. Commit them on a branch.

## Change something

1. Create a branch: `git switch -c <name>`.
2. Make your change and commit it.
3. Open a pull request.

The guard refuses a commit on `main`, and every commit for a reader. Its message names the problem. Never skip it with `--no-verify`.

## Run the tests

```sh
node --test scripts/test/
```

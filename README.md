# Wiki starter pack

A starting point for a team's client-project wiki that AI agents keep up to date. Agents read the project's sources, write wiki pages where every fact cites its source, and answer questions from those pages. Sources are redacted before they go in, so the wiki is safe to share.

The idea of a wiki that a model writes and keeps up comes from Andrej Karpathy's LLM wiki. This pack adds a reviewer that checks each page against its sources, scripts that enforce the rules, redaction, and a team workflow in git.

## Status

Work in progress. The repo is being rebuilt one part per pull request. This first part holds the workshop: its records, working style and pre-commit guard. The pack follows. See [workshop/status.md](workshop/status.md).

## Folders

| Folder | Holds |
|---|---|
| `workshop/` | Decisions and status for building the pack |
| `scripts/` | What runs by default: the pre-commit guard and the prompt hook |
| `working-styles/` | How agents write and work while building the pack |
| `.githooks/` | The pre-commit hook |

## Work on the repo

The pre-commit guard refuses commits on `main` and blocks private words, such as client names, from this public repo. With Claude Code, a prompt hook turns it on. Without an agent, turn it on once per clone:

```sh
node scripts/guard.mjs install
```

Run the tests with:

```sh
node --test scripts/test/
```

Agents start from [AGENTS.md](AGENTS.md). Decisions and their reasons are in [workshop/decisions.md](workshop/decisions.md).

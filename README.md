# Wiki starter pack

A starter pack for a project wiki that AI agents keep up to date. Agents read the project's sources (docs, chats, tickets), write wiki pages with citations, and answer questions from those pages.

## How it works

A new wiki starts small and grows its setup only when it needs to.

1. **Start.** A script copies the pack into a new repo: a pattern doc, a seed setup and one knowledge area folder.
2. **Ingest.** Agents read the sources and write the pages. Every fact cites its source.
3. **Evolve.** When the wiki gets messy or its knowledge areas change, you run `evolve`. It shows what looks wrong and suggests tested fixes from a shared catalog. You choose which fixes to apply.

A knowledge area is a team, an epic or the whole wiki. Each knowledge area has its own sources, pages and decisions.

## Status

Work in progress. The pack is being rebuilt part by part. `pack/` has the seed: add, ingest, ask and check. Start a wiki from it with:

```
node scripts/start-new-wiki.mjs <folder> --knowledge-area <name> [--owner <name>]
```

## Folders

| Folder | Holds |
|---|---|
| `pack/` | What a new wiki repo starts with |
| `catalog/` | Shared fixes, each with the mess signal it answers, its files and its test |
| `scripts/` | The generator that starts a new wiki from `pack/` |
| `tests/` | Synthetic test data and notes from test runs |
| `workshop/` | Decisions, status and plans for building the pack |
| `working-styles/` | How agents write and work while building the pack |

## Build the pack

To work on the pack itself, turn on the pre-commit checks once per clone:

```sh
node working-styles/default/scripts/guard.mjs install
```

Agents start from [AGENTS.md](AGENTS.md). Decisions and their reasons are in [workshop/decisions.md](workshop/decisions.md).

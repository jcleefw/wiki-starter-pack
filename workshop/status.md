---
title: Status
status: active
owner: Builder
updated: 2026-12-21
---

# Status

Open work only. Decisions are in [decisions.md](decisions.md).

The repo is rebuilt one part per pull request. The branches `restructure` and `phase-5-tests` are parts bins: take a part from them, fit it to the goal in [AGENTS.md](../AGENTS.md), and open a small pull request.

## To discuss

| Item | Owner |
|---|---|
| A wiki may read learnings from the public starter repo, and each pack rule names its learning. This conflicts with the `restructure` row "A wiki never fetches from the starter repo", which may narrow to fixes only. | Builder |
| Whether `decisions.md` becomes a list of headlines, each the current rule plus a link to its story in `learnings/`. | Builder |
| The open questions in `workshop/status.md` on `restructure`. Each returns with its part. | Builder |
| Other harnesses, essentials only: how a harness other than Claude Code turns on the guard and asks for `USER_NAME`. Today only `.claude/settings.json` does both, and others need `guard.mjs install` by hand. | Builder |

## Next

| Step | Owner |
|---|---|
| How a repo extension in `extensions/<name>/` gets turned on. Decide when the first one arrives. | Builder |
| Pack folders and `README.md`. | Builder |
| `add` and redaction. | Builder |
| The ingest loop with reviewer and footnotes. | Builder |
| `ask`. | Builder |
| `learnings/` with the first stories, written from the phase 5 run notes on `phase-5-tests`. | Builder |

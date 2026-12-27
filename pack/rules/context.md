# Context rules

What an agent does when the context-size hook speaks. The hook is optional: it runs only when `CONTEXT_SIZE` is on. The hook names this file in its warning, and `node scripts/rules.mjs print context` prints it.

## Options

A team's taste, so the option is off until a builder lists it in `rules.on` in `wiki.config.json`.

| Option | Builds on | Rules out | Rule |
|---|---|---|---|
| `CONTEXT_SIZE` | | | When the hook warns about the context size, say whether it is safe to compact. Safe means no uncommitted changes, no uncommitted edit to `status.md`, no question waiting for the user and no decision unrecorded. The hook checks the first two. When a message starts with "go", write the handoff into `status.md` before the work (the queued checklist, the decisions made and any open question) and record decisions in the knowledge area's `decisions.md`. When the work is done, offer to compact. A reader commits nothing, so a reader's handoff stays uncommitted. |

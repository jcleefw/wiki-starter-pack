# Agent instructions

Every session in this wiki reads this file in full. It holds what a folder listing cannot tell you.

## Where things live

| Path | Holds |
|---|---|
| `knowledge-areas/<name>/` | One knowledge area: a part of the wiki with its own decisions |
| `knowledge-areas/<name>/decisions.md` | The rules this knowledge area adds to this file |
| `knowledge-areas/<name>/knowledge-area.json` | Its name, parent and owner |
| `wiki.config.json` | Settings, such as the timestamp format |
| `scripts/` | The commit guard and the profile script, with tests |
| `.agents/profile.local.env` | This user's role, private and never committed |

- The user may say "area" for a knowledge area. When it is unclear which they mean, ask.
- Add a knowledge area with `node scripts/knowledge-area.mjs new <name>`.
- Before work in a knowledge area, read the Topics line of its `decisions.md`, then only the topic you work in.
- File a new decision as a row at the top of its topic's table. When no topic fits, suggest a new topic to the user.

## Roles

The user's role is `USER_TYPE` in `.agents/profile.local.env`. A prompt hook asks for it while it is missing.

| Role | May change |
|---|---|
| Reader | Nothing. Commits nothing. |
| Maintainer | Sources, pages (only in an ingest) and its own knowledge area's `decisions.md` |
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

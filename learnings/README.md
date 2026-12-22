# Learnings

The stories behind the rules in [AGENTS.md](../AGENTS.md), and learnings that have not become a rule yet. A rule keeps its instruction in `AGENTS.md`. Its reason and history live here, so a reader with no background can follow why the rule exists. Every rule has a story. A story may have no rule yet.

## Story shape

A story opens with front matter. An agent reads it to pick a story without reading the body.

| Key | Holds |
|---|---|
| `title` | The story's name |
| `topic` | A decision topic: Direction, Learnings or Checks |
| `tags` | A few free words |
| `rule` | The `AGENTS.md` rule ID, or `none` while the learning has no rule |
| `summary` | One line. The body keeps its full summary paragraph. |


Each story opens with a summary: the rule and its reason in brief. Six headings follow.

| Heading | Holds |
|---|---|
| The sources | What the rule applies to, explained without project names |
| Cases | Short cases that led to the rule. Each stands alone. Several may lead to the same result. |
| What we tried | The fix, and how far it helped |
| Why | The cause behind both |
| What to do | When to use the rule, and when not |

## Writing a story

- Write only what a file in this repo shows. Check it, but do not cite it in the story.
- Name nothing that goes stale. Story: [no-stale-references](no-stale-references.md). {#NO_STALE_REFERENCES}
- Where the history is not recorded, write "Not recorded" under the heading. Never invent an incident.
- Name no client and no person.

## Stories

| Rule | Story |
|---|---|
| `UPDATE_RECORDS` | [update-records.md](update-records.md) |
| `NAME_THE_LEVEL` | [name-the-level.md](name-the-level.md) |
| Never commit on `main` | [no-commits-on-main.md](no-commits-on-main.md) |
| `NO_NOW_SECTION` | [no-now-section.md](no-now-section.md) |
| `ROLE_NOT_TITLE` | [role-not-title.md](role-not-title.md) |
| `NO_STALE_REFERENCES` | [no-stale-references.md](no-stale-references.md) |
| `DEFAULT_CHECKS_APART` | [default-checks-stay-apart.md](default-checks-stay-apart.md) |
| `ASCII_DIAGRAM` | [ascii-diagram.md](ascii-diagram.md) |

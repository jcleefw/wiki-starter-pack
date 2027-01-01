# Learnings

The stories behind the rules in [AGENTS.md](../AGENTS.md), and learnings that have not become a rule yet. A rule keeps its instruction in `AGENTS.md`. Its reason and history live here, so a reader with no background can follow why the rule exists. A rule has a story when its reason is not clear from the rule. A story may have no rule yet.

## Story shape

A story opens with front matter. An agent reads it to pick a story without reading the body.

| Key | Holds |
|---|---|
| `title` | The story's name |
| `topic` | A decision topic: Direction, Learnings or Checks |
| `stage` | `watching`, `watchout` or `decided` |
| `tags` | A few free words |
| `rule` | The `AGENTS.md` rule ID, or `none` while the learning has no rule |
| `summary` | One line. The body keeps its full summary paragraph. |

## Stages

A learning is not always a decision. The stage says where it stands.

| Stage | Meaning | Next |
|---|---|---|
| `watching` | Too few cases to act on. It may become a decision. | Add cases as they occur. Graduate it when the action is clear. |
| `watchout` | Too unpredictable to become an action | None |
| `decided` | A rule or a decision row exists | None |

The `rule` key is `none` until the stage is `decided`.

## Story body

Each story opens with a summary: the rule and its reason in brief. Five headings follow.

| Heading | Holds |
|---|---|
| The sources | What the rule applies to, explained without project names |
| Cases | Short cases that led to the rule. Each stands alone. Several may lead to the same result. |
| What we tried | The fix, and how far it helped |
| Why | The cause behind both |
| What to do | When to use the rule, and when not |

## Writing a story

- Check every decision for a story. Before writing a new one, read the index and the stories on the same topic, and grow one that fits. Write a new story only when none fits. {#GROW_BEFORE_NEW_STORY}
- Write only what a source shows: a file in this repo, or a ruling the user gave. Before you write a Cases bullet, name its source to yourself. If you cannot, write "Not recorded". Do not cite the source in the story.
- Name nothing that goes stale. Story: [no-stale-references](no-stale-references.md). {#NO_STALE_REFERENCES}
- Where the history is not recorded, write "Not recorded" under the heading. Never invent an incident.
- Name no client and no person.
- **Write for a reader who has never opened this repo.** The summary must make sense to them. State the lesson in general words first, then show this repo's case as an example of it. {#STORY_PLAIN_CONTEXT}
  - Define each repo term the first time the story uses it, in one plain phrase. A short table under "The sources" works for several terms.
  - Make each case something a stranger can picture: what the agent or user did, and what went wrong. Say what "an earlier wiki" was, or write "Not recorded".
  - Use no word you made up and no word that belongs to one tool. Say what the thing does.

## Stories

The index of every story, grouped by stage. Add a row here when a story is written, and move it when its stage changes.

### Decided

| Rule | Story |
|---|---|
| `CORRECTION_LOOP` | [when-a-rule-needs-a-script.md](when-a-rule-needs-a-script.md) |
| `CHECK_BEFORE_CLAIM` | [check-before-you-claim.md](check-before-you-claim.md) |
| `SESSION_START_READ` | [session-start-read.md](session-start-read.md) |
| `UPDATE_RECORDS` | [update-records.md](update-records.md) |
| `NAME_THE_LEVEL` | [name-the-level.md](name-the-level.md) |
| `NO_MAIN_COMMIT` | [no-commits-on-main.md](no-commits-on-main.md) |
| `RULE_ID_TAG` | [rule-names.md](rule-names.md) |
| `COMMIT_BY_PURPOSE` | [commit-by-purpose.md](commit-by-purpose.md) |
| `NO_COUNTS` | [no-counts.md](no-counts.md) |
| `NO_NOW_SECTION` | [no-now-section.md](no-now-section.md) |
| `ROLE_NOT_TITLE` | [role-not-title.md](role-not-title.md) |
| `PRIVATE_PROFILE` | [private-profile.md](private-profile.md) |
| `NO_STALE_REFERENCES` | [no-stale-references.md](no-stale-references.md) |
| `DEFAULT_CHECKS_APART` | [default-checks-stay-apart.md](default-checks-stay-apart.md) |
| `ASCII_DIAGRAM` | [ascii-diagram.md](ascii-diagram.md) |
| `ONE_QUESTION` | [one-question-per-reply.md](one-question-per-reply.md) |
| `SMALL_CHUNKS` | [short-answer-first.md](short-answer-first.md) |
| `COMPACT_AT_BREAK` | [offer-to-compact.md](offer-to-compact.md) |
| `CLOSED_STAYS_CLOSED` | [closed-stays-closed.md](closed-stays-closed.md) |
| `KEEP_USER_FACTS` | [keep-user-facts.md](keep-user-facts.md) |
| none | [choices-live-in-the-config.md](choices-live-in-the-config.md) |
| none | [front-matter-read-first.md](front-matter-read-first.md) |
| none | [right-model-for-the-task.md](right-model-for-the-task.md) |
| none | [settled-taxonomy.md](settled-taxonomy.md) |
| none | [several-knowledge-areas.md](several-knowledge-areas.md) |
| none | [decision-row-format.md](decision-row-format.md) |
| none | [pack-agents-short-map.md](pack-agents-short-map.md) |
| none | [generator-starts-from-the-sample.md](generator-starts-from-the-sample.md) |

### Watching

| Rule | Story |
|---|---|
| none | [decisions-file-growth.md](decisions-file-growth.md) |

### Watchout

None yet.

# A story names nothing that goes stale

**Summary.** A story names no branch, date, commit, row, line number or tool plan. It tells the context in words instead. Those names point into a repo that keeps moving, so a later reader has nothing to follow.

## The sources

- The stories in this folder, read by someone with no background, long after they were written.
- A repo whose branches come and go, whose rows get edited, and whose files move.

## Cases

- **A branch name.** An early draft said a change came from a named working branch. Once that branch is merged and deleted, the name leads nowhere, and the reader cannot tell what the branch was.
- **A dated row.** A draft cited a decision by its date. A row's date moves each time the row changes, so the citation soon points at the wrong row, or at none.
- **A line number or commit.** Both stop matching as soon as the file changes.
- **A tool's plan.** A hosting plan's limits change, and a story that rests on one dates itself.

## What we tried

Tell what happened and why, in plain words. Say "a working branch held client content" and not the branch's name. Say "the pack was first built as one large pull request" and not which one.

## Why

A story is read for its context: what went wrong, and why the rule exists. A name is only a pointer to that context, and the pointer breaks when the repo moves. Words about what happened keep their meaning.

## What to do

- Write the situation, not its label.
- Check a draft for branch names, dates, commits, row references, line numbers and plan names before you commit it.
- Keep a fact only if a reader years later could still follow it without looking anything up.

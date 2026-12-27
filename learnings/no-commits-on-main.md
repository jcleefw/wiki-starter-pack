---
title: Never commit on main
topic: Checks
stage: decided
tags: [git, review, guard]
rule: NO_MAIN_COMMIT
summary: Keep changes off main until they are solid and reviewed, and check it by script.
---

# Never commit on main

**Summary.** Keep changes off `main` until they are solid and reviewed. Work happens on a branch and reaches `main` through a small pull request. Its author does not merge it. This stops a working branch from landing on `main` by accident, before the work is fleshed out or checked.

## The sources

- A repo whose readers read `main`. Whatever lands there is what they take as true.

## Cases

Each case alone leads to the same rule.

- **A large change.** The pack was first built as one big pull request. Nobody could trace what changed or why, so it was split into small parts, one per pull request.
- **A history that must not be shared.** One working branch held client content in its history. It stayed local and was never pushed. A habit of committing straight to the shared branch would have had no such barrier.
- **A host with no branch protection.** Some plans offer no setting that blocks a direct push to `main`. There, only the author's habit and a local check stand in the way. Where the host does protect `main`, this case does not apply.
- **An accidental merge.** Not recorded.

## What we tried

- A local check refuses a commit on `main`.
- Small pull requests, one part at a time.
- The author never merges their own pull request.

## Why

`main` is the version people trust. A change belongs there only after it has been shaped and reviewed, whatever the host allows.

## What to do

- Branch before the first commit.
- Keep the check in a script that works with or without host protection.
- Treat a skipped local check as a breach of the rule, not a way round it.
- Rebase the branch on `origin/main` before work.
- The pre-commit guard refuses a commit on `main`. `--no-verify` skips it, which is the skipped check above.

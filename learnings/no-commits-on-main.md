# Never commit on main

**Summary.** Branch first. Work reaches `main` by a small pull request, one part at a time, and its author never merges it. Readers read `main`, and the free plan has no branch protection, so a script has to stand in for the protection.

## The sources

- The public starter repo on the free plan. GitHub branch protection is not available.

## What went wrong

- One large pull request, from `restructure`, "was hard to trace" (`workshop/decisions.md`, Direction, 2026-12-21).
- `initial-pack`'s history holds client content, so it stays local and is never pushed (same row).

## What we tried

- The pre-commit guard refuses a commit on `main`.
- `main` is rebuilt one part per small pull request.
- A branch is rebased on `origin/main` before work.

## What it broke

The guard is a local hook. `--no-verify` skips it, which is why the rule names it.

## Why

Without branch protection, only the author's habit and the local hook keep `main` clean.

## What to do

Run `git switch -c <name>` before the first commit. Open a small pull request. Leave the merge to someone else.

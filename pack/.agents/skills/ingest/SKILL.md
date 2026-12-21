---
name: ingest
description: "Turn the sources that changed since the last ingest into page changes, reviewed and committed in one run. Also fixes pages when no source changed. Use when the user says \"ingest\", \"ingest <knowledge-area>\" or \"fix <page>\"."
---

# /ingest

Updates one knowledge area's pages from its changed sources. The script takes the lock, lists the sources and commits. The agents find facts, write pages and review them. Run every command from the wiki root.

## Input

- **Knowledge area:** the one the user names. With one knowledge area in `knowledge-areas/`, use it. With several and none named, ask which.

## Steps

1. If the current branch is `main` or `master`, create a branch: `git switch -c ingest/<knowledge-area>`. The guard refuses commits there.
2. Run `node scripts/ingest.mjs start --knowledge-area <knowledge-area>`.
   - **Nothing changed:** tell the user. Stop.
   - **Refused:** show the message. Stop.
3. Run steps 4 to 7 once per group that start printed, in order. When start printed one list of sources, that list is the only group.
4. Give the fact finder this group's sources and the pages that cite them. Give the removed sources with the first group only. If it found no facts and nothing to remove, go to the next group.
5. Give the page writer the fact finder's report and the start time. Then run `node scripts/ingest.mjs footnotes --knowledge-area <knowledge-area>`.
6. Run the reviewer on the knowledge area.
   - **Block:** give the page writer the blocks, run the footnotes command again, then run the reviewer again.
   - After three blocks in a row, stop and tell the user. The lock stays until finish or `ingest.mjs stop`.
7. Go to the next group. After the last group, go on.
8. Run `node scripts/ingest.mjs finish --knowledge-area <knowledge-area> --summary "<one line: what the pages gained>"`.
   - **Check problems:** give the page writer the findings, then run the footnotes command and go back to step 6.
   - **Commit refused:** show the guard's message. Stop.
9. Report to the user, as in "Report".

## Fix run

When pages need a fix and no source changed, such as a check finding or a changed writing rule:

1. Branch off `main` or `master` as in step 1.
2. Run `node scripts/ingest.mjs start --knowledge-area <knowledge-area> --fix`.
3. Give the page writer the pages and what to fix: the check findings, or the rule.
4. Continue from step 6, with a summary that names the fix.

## Report

- The pages changed, each with a few words on what changed.
- The sources read, and those with nothing for the wiki, with why.
- Contradictions the pages now show.
- The branch name. The changes reach `main` by pull request.

## Never

- Write a page yourself. The page writer does.
- Commit by hand. `ingest.mjs finish` is the only commit.
- Push or open a pull request without the user asking.

---
name: ask
description: "Answer a question from the wiki's pages with citations, and offer to save a good answer as a page. Use when the user asks a question about what the wiki covers."
---

# /ask

The answerer answers from the pages. Saving an answer is a small ingest run, with the same review and checks as any page. Run every command from the wiki root.

## Input

- **Question:** the user's words.
- **Knowledge area:** the one the user names. With one knowledge area in `knowledge-areas/`, use it. With several and none named, ask which.

## Steps

1. Give the answerer the question and the knowledge area.
2. Show the answer as returned, with its footnotes and what is not in the wiki.
3. Offer to save the answer only when all of these hold. Ask once, and stop if the answer is no.
   - The answerer marked it worth saving.
   - The wiki answered at least part of the question.
   - `USER_TYPE` in `.agents/profile.local.env` is not `reader`. A reader commits nothing.
4. To save:
   1. If the current branch is `main` or `master`, create a branch: `git switch -c answer/<topic>`.
   2. Run `node scripts/ingest.mjs start --knowledge-area <knowledge-area> --answer`.
   3. Give the page writer the answer, the question and the start time.
   4. Run the reviewer on the knowledge area. On a block, give the page writer the blocks and run the reviewer again.
   5. Run `node scripts/ingest.mjs finish --knowledge-area <knowledge-area> --summary "<the question>"`. On check problems, give the page writer the findings and go back to step 4.
5. Report the saved page and the branch. The page reaches `main` by pull request.

## Never

- Answer yourself. The answerer does, so the answer stays inside the wiki.
- Save a page the user did not ask for.
- Commit by hand, push, or open a pull request without the user asking.

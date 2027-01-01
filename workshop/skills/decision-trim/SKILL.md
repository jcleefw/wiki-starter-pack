---
name: decision-trim
description: Trim workshop/decisions.md in one pass. A script flags long rows, rows out of date order, overlapping rows and paths that are gone; you group by topic, look for conflicts and patterns, and propose changes. Use when the user says "trim decisions". Does not commit until the user has seen the result.
metadata: { layer: engine }
---

# /decision-trim

Rule: a long row is allowed. The trim is a periodic review of all rows together, not a length cut. The script flags. You judge. The user approves.

## When

- The user asks. Do not trim on your own: grouping needs enough rows to show patterns.

## Steps

1. **Flag.** `node workshop/scripts/decisions-trim.mjs`. Each flag is `topic  line  reason  text`.
2. **Group.** Read each topic's table, newest rows first.
3. **Look for what the script misses:**
   - two rows that conflict, or one that changes the other without saying so,
   - a rule repeated in several rows (a pattern one row could hold),
   - a row that is a repo rule, which belongs in `AGENTS.md` and not in the decisions,
   - a rejected option that is no longer needed, and one that someone may propose again (keep it).
   - a row that a script, or a file agents already load, holds. Read the script's header, code or tests for each row, and run it on a small example if that is safe. Write "not checked" for what you did not read. Then give a verdict:

     | Verdict | When |
     |---|---|
     | Cut | The script or file holds the decision and any reason a future agent needs |
     | Shorten | The same is true, but the row also holds a reason or a rejected option written nowhere else. Keep that part. |
     | Keep | The part is not built, the row rejects something or says what is left out, or a story needs the row |
4. **Judge each flag.**

   | Case | Action |
   |---|---|
   | Long, and the length is the user's detail | Keep. |
   | Long, with a clause no future agent needs | Propose a cut. Keep every fact the user gave. |
   | Out of date order | Propose moving the row up, among rows of the same date. If its date is wrong, propose fixing the date. |
   | Two rows overlap | Propose one merged row, in the user's words. |
   | Two rows conflict | Do not pick. Ask the user which stands, one conflict per message. |
   | Names a path that is gone | Fix the path. A pack path, a file made at run time or a branch name is a false positive: say so. |
   | Done and no longer a rule | Propose removing it. Say why. |

5. **Propose.** List each change as `line - keep/merge/cut/ask - why`, conflicts first. Wait for the user's approval.
6. **Edit.** Apply only the approved changes. Do not commit. The user wants to see the result first. A changed row takes the date of its last change.
7. **Report.** Re-run the script. Say which flags remain and why.

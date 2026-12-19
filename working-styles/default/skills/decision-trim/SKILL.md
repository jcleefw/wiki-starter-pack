---
name: decision-trim
description: Trim the decision files (workshop/decisions.md, wiki/content-decisions.md and project/decisions.md) in one pass. A script flags long rows, overlapping rows and paths that are gone; you group by topic, look for conflicts and patterns, and propose changes. Use when the user says "trim decisions" or the guard prints DECISIONS-TRIM. Does not commit until the user has seen the result.
metadata: { layer: engine }
---

# /decision-trim

Rule: a long row is allowed. The trim is a periodic review of all rows together, not a length cut. The script flags. You judge. The user approves.

## When

- The guard prints `DECISIONS-TRIM`: 15 or more decisions were added to a file since the last trim.
- The user asks. Do not trim earlier on your own: grouping needs enough rows to show patterns.

## Steps

1. **Flag.** `node working-styles/default/scripts/decisions-trim.mjs`. The first line of each file gives the count since the last trim. Each flag is `topic  line  reason  text`.
2. **Group.** Read each topic's table. Rows added since the last trim come first.
3. **Look for what the script misses:**
   - two rows that conflict, or one that changes the other without saying so,
   - a rule repeated in several rows (a pattern one row could hold),
   - a row that records a vendor fact or a content choice in the wrong file,
   - a rejected option that is no longer needed, and one that someone may propose again (keep it).
4. **Judge each flag.**

   | Case | Action |
   |---|---|
   | Long, and the length is the user's detail | Keep. |
   | Long, with a clause no future agent needs | Propose a cut. Keep every fact the user gave. |
   | Two rows overlap | Propose one merged row, in the user's words. |
   | Two rows conflict | Do not pick. Ask the user which stands, one conflict per message. |
   | Names a path that is gone | Fix the path, or note that the row records a deletion. |
   | Done and no longer a rule | Propose removing it. Say why. |

5. **Propose.** List each change as `line - keep/merge/cut/ask - why`, conflicts first. Wait for the user's approval.
6. **Edit.** Apply only the approved changes. Do not commit. The user wants to see the result first.
7. **Commit.** After the user approves, commit with a subject that starts `decisions trim:`. That commit resets the counter. Stage by name.
8. **Report.** Re-run the script. Say which flags remain and why.

An edited or removed row prints `DECISIONS-EDIT` at commit. For a trim, say that the user approved the edit.

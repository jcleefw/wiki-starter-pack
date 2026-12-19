---
name: status-trim
description: Trim workshop/status.md before a merge to main. A script flags lines that look finished or point at scratch files; you judge each flag and propose cuts. Use when the user says "trim status" or before a merge. Does not commit.
metadata: { layer: engine }
---

# /status-trim

Rule: status.md holds open and in-flight work only (its header). The script flags. You judge. The user approves.

## Steps

1. **Flag.** `node working-styles/default/scripts/status-trim.mjs`. Each line is `line  reason  text`.
2. **Judge each flag.** Read the section around it.

   | Case | Action |
   |---|---|
   | Done, nothing left to do | Cut. |
   | Done, but a "Failed if" test is still open (a Watch section) | Keep the test, cut the history. |
   | Still true after the work merges | It is a decision. Add a row to `workshop/decisions.md` if none exists, then cut. |
   | Open work with a done word in it | Keep. Say it is a false positive. |
   | Scratch path | Cut the path. Keep the open work if any. |

3. **Also look for what the script misses:** a Watch section that has proven out, an item moved to `gaps.md`, a counted number (`plan-check.mjs`).
4. **Propose.** List each cut as `line - keep/cut - why`, high-value first. Wait for the user's approval.
5. **Edit status.md.** Do not commit. The user wants to see the result first.
6. **Report.** Re-run the script. Say which flags remain and why.

Do not touch the "Where we are" section unless the user says so.

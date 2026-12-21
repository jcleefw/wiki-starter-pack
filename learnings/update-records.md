# Record changes as new rows, never as notes

**Summary.** When a decision changes, write a new row, merge into the old row or remove the old row. Never add an "Amended" note. A note turns a row into a diary.

## The sources

- `workshop/decisions.md`: one row per decision, with its reason.
- `workshop/status.md`: open work only.

## What went wrong

A decision row that grows "amended on…" notes reads as a history of what was said. A later reader must replay it to learn what is true now.

## What we tried

- The workshop rule: a changed decision is a new row, a merge or a removal.
- On the `restructure` branch, the pack refused diary style: "dated narration, 'said/confirmed' history, or several dates in one row or status line" (`workshop/decisions.md` on `restructure`, row of 2026-12-19).

## What it broke

Not recorded.

## Why

That row gives the cause: "length can carry facts, but diary style never helps a reader."

## What to do

Edit the record so it states what is true now. Git holds the history.

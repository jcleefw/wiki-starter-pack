---
title: Record changes as new rows, never as notes
topic: Direction
stage: decided
tags: [records, decisions, status]
rule: UPDATE_RECORDS
summary: Change the row, merge into it or remove it. Never add an "Amended" note, and date the row by its last change.
---

# Record changes as new rows, never as notes

**Summary.** When a decision changes, write a new row, merge into the old row or remove the old row. Never add an "Amended" note. A note turns a row into a diary.

## The sources

- The decisions file: one row per decision, with its reason.
- The status file: open work only.

## Cases

- **Notes on a row.** A row that grows "amended on…" notes reads as a record of what was said. A later reader must replay it to learn what is true now.
- **Dated narration.** Rows and status lines with several dates, or "said" and "confirmed" wording, read as a diary. Length can carry facts. Diary style never helps a reader.
- **A date that did not move.** A row's date shows when it last changed. If an edited row keeps its first date, a reader cannot tell how current it is.
- **A row left in place after its date changed.** A table reads newest first. An edited row that takes today's date but stays where it was sits below older rows, so the table reads out of order and an appended row looks like the oldest.

## What we tried

Edit the record so it states what is true now. Version control keeps the history.

## Why

A record is read for the current answer. A diary makes the reader dig for it.

## What to do

1. Read the record first. Check what it holds before you write.
2. Find the rows that the change touches. A decision may sit in more than one.
3. Update each one so it states what is true now. Change the row, merge into it or remove it. Do not append to it.
4. Set the row's date to the day of the change. The date shows when the row last changed, not when it was first written.
5. Move the row to its place. A table is newest first, so a changed row goes to the top among rows of the same date or older.
6. Check that no row is left saying the old thing.

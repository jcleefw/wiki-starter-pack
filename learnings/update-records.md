---
title: Record changes as new rows, never as notes
topic: Direction
stage: decided
tags: [records, decisions, status]
rule: UPDATE_RECORDS
summary: Change the row, merge into it or remove it. Search the decisions file before adding one, never add an "Amended" note, date the row by its last change, and cut what a check flags.
---

# Record changes as new rows, never as notes

**Summary.** When a decision changes, edit its row so it states what is true now. Merge it into another row, or remove it. Never add an "Amended" note to the old row. A note turns a record into a diary, and the reader has to replay the diary to learn the current answer. Version control already keeps the history.

## The sources

- **The decisions file:** a table of rows, one per decision, with its reason. It is grouped by topic, and the newest row comes first in each topic. A row's date is the day it last changed.
- **The status file:** a table of open work only.
- **Version control (Git):** keeps every earlier version of both files, so nothing is lost by editing a row.

## Cases

- **Notes on a row.** A row that grows "amended on…" notes reads as a record of what was said. A later reader must replay it to learn what is true now.
- **Dated narration.** Rows and status lines with several dates, or "said" and "confirmed" wording, read as a diary. Length can carry facts. Diary style never helps a reader.
- **A date that did not move.** A row's date shows when it last changed. If an edited row keeps its first date, a reader cannot tell how current it is.
- **A row left in place after its date changed.** A table reads newest first. An edited row that takes today's date but stays where it was sits below older rows, so the table reads out of order and a row added at the top looks like the oldest.
- **A second row for a decision that already has one.** The new row says nearly what an old row says. A reader finds two rows and must work out which one stands. An old rejected row is the easiest to miss. Search the file first, and edit the row that covers it.
- **Rewording around a flag.** A check flags a long or diary-style line, and the writer rewords it so the flag clears. The fault stays and only the wording changes. Cut what the check flags.

## What we tried

Edit the record so it states what is true now. Version control keeps the history.

## Why

A record is read for the current answer. A diary makes the reader dig for it.

## What to do

1. Read the record first. Check what it holds before you write.
2. Search the decisions file for the change, rejected rows included. If a row covers it, name that row and edit it instead of adding another. A decision may sit in more than one row.
3. Update each one so it states what is true now. Change the row, merge into it or remove it. Do not append to it.
4. Set the row's date to the day of the change. The date shows when the row last changed, not when it was first written.
5. Move the row to its place. A table is newest first, so a changed row goes to the top among rows of the same date or older.
6. Check that no row is left saying the old thing.
7. When a check flags a line, cut what it flags. Never reword around it.

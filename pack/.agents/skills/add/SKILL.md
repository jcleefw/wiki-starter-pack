---
name: add
description: "Add one source file to a knowledge area: copy it in, redact it, then commit it or hold it back. Use when the user says \"add <file>\" or gives a file for the wiki."
---

# /add

Brings one text file into a knowledge area's `sources/`. The script does the copying, the patterns and the commit. The `wiki-redaction-agent` does the reading. Run every command from the wiki root.

## Input

- **File:** the path the user gives.
- **Knowledge area:** the one the user names. With one knowledge area in `knowledge-areas/`, use it. With several and none named, ask which.
- **Origin:** where the file came from, if the user says. Leave it out otherwise.

## Steps

1. If the current branch is `main` or `master`, create a branch: `git switch -c add/<file name>`. The guard refuses commits there.
2. Run `node scripts/add.mjs start <file> --knowledge-area <knowledge-area>`, adding `--origin "<where>"` when known.
3. If start refuses, handle it and stop or retry:
   - **Name exists:** pick a clear new name yourself and run start again with `--name <new name>`. If the user says the file is a new version of the one there, ask before you use `--replace`.
   - **Binary file:** tell the user binary files are not supported yet. Stop.
   - **Nothing picked:** start names the options to pick from, such as `WIKI_PRIVATE` or `WIKI_PUBLIC`. Picking one is a setup change: tell the user a builder adds it to `rules.on` in `wiki.config.json`. Stop.
   - **People file missing:** `PEOPLE_FILE` is on and start names the missing file. Writing it is a setup change: tell the user a builder writes it. Stop.
   - **Anything else:** show the message. Stop.
4. Give the `wiki-redaction-agent` the source path, the pattern hits and the redaction rules, all as start printed them.
5. Run `node scripts/add.mjs finish <path> --verdict <verdict>`. For a hold, add `--reason "<reason>"` from the agent's report.
6. If finish refuses a clean verdict because a pattern still matches, run start again on the original with `--replace`, then repeat from step 4.
   - If finish refuses a hold because a file with that name is already held, tell the user. The held file waits for a person first. To hold this one too, run start again with `--name <new name>`.
7. Report to the user, as in "Report".

## Report

- **Committed:** the source path, and the kinds removed with their lines. Never the values. Name the branch: the source reaches `main` by pull request.
- **Held:** the held path and the reason. Say what the user can do next:
  - edit the original and run add again, or
  - leave it out, and delete the held copy.
- **Not in the people file:** when the agent's report names people, pass them on, and say a builder adds them to `people.md`.
- **Maybe a public contact:** when the agent's report lists lines, ask the user whether each removed email is a public support contact. The source is already committed with it removed. On a yes, a builder adds the exact address to `redaction.publicContacts` in `wiki.config.json`, then you run add again on the original with `--replace`.
- **New internal hosts:** when the `wiki-redaction-agent`'s report names any, list them, and say a builder adds them to `redaction.internalHosts` in `wiki.config.json`.

## Never

- Commit by hand. `add.mjs finish` is the only commit.
- Read or quote a removed value back to the user.
- Edit a source by hand after finish has committed it. A source that keeps changing, such as a live document, is updated in place: add it again with `--replace`.

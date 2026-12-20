# Redaction rules

What the add step takes out of a source before it is committed, and what it keeps. The redaction checker reads this file. A knowledge area's own redaction rules sit in its `decisions.md` and add to these.

## Two passes

The add script runs the first pass, and an agent runs the second.

| Pass | Who | Finds |
|---|---|---|
| 1 | `scripts/add.mjs` patterns | Known formats: keys, tokens, passwords in URLs, emails, phone numbers |
| 2 | Redaction checker agent | What a pattern cannot see: a detail that is private because of what it is about |

## Remove

- **Contact details of a person:** a personal email, phone number or home address, including one written in words. {#REDACT_CONTACT}
- **Secrets the patterns missed:** a key or password split across lines, quoted, or in a code block. {#REDACT_SECRET}
- **Private details about a person:** health, family, pay, performance or a complaint. {#REDACT_PRIVATE}
- **Links that grant access:** a meeting link with a passcode, a share link with a token, an invite link. {#REDACT_ACCESS_LINK}

## Keep

- **People where they matter:** a name or role tied to a decision, an owner, a commitment or a question. {#KEEP_PEOPLE}
- **Organizations and products:** company and product names, public URLs and public support contacts. {#KEEP_ORGS}
- **Facts:** dates, numbers, settings and test results that are not secrets. {#KEEP_FACTS}

## Placeholder

A removed value becomes `[removed: <kind>]`. The kind is a few lowercase words, such as `[removed: home address]`. The value itself is never written anywhere else, including the agent's report.

## Hold

A source is held when redaction cannot make it fit for the wiki. A held source moves to its knowledge area's Git-ignored `held/` folder, with the reason in `held/HELD.md`.

- **Sensitive as a whole:** the source is about a private matter, such as a complaint or a person's pay. {#HOLD_SENSITIVE}
- **Nothing left:** after redaction the source says nothing useful. {#HOLD_EMPTY}
- **Unsure:** the agent cannot tell whether a detail is private. The reason says what it is unsure about, never the value. {#HOLD_UNSURE}

A hold should be rare. Frequent holds mean the person adding sources needs help choosing them.

# Redaction rules

What the add step takes out of a source before it is committed, and what it keeps. `add.mjs start` prints these rules, with only the options this wiki turned on, and the `wiki-redaction-agent` follows what it printed. A knowledge area's own redaction rules sit in its `decisions.md` and add to these.

## Two passes

The add script runs the first pass, and an agent runs the second.

| Pass | Who | Finds |
|---|---|---|
| 1 | `scripts/add.mjs` patterns | Known formats: keys, tokens, passwords in URLs, emails, phone numbers. With options on, links to the hosts in `redaction.internalHosts`, and not emails at `redaction.workEmailDomains`. In any wiki, it keeps the exact addresses in `redaction.publicContacts`. Names stay. |
| 2 | `wiki-redaction-agent` | What a pattern cannot see: a detail that is private because of what it is about |

## Remove

These keep the wiki safe to share, so every wiki keeps them.

- **Contact details of a person:** a personal email, phone number or home address, including one written in words. {#REDACT_CONTACT}
- **Secrets the patterns missed:** a key or password split across lines, quoted, or in a code block. {#REDACT_SECRET}
- **Private details about a person:** health, family, pay, performance or a complaint. {#REDACT_PRIVATE}
- **Links that grant access:** a meeting link with a passcode, a share link with a token, an invite link. {#REDACT_ACCESS_LINK}

## Keep

- **Organizations and products:** company and product names, and public URLs. {#KEEP_ORGS}
- **Public support contacts:** pass 1 keeps an address listed in `redaction.publicContacts` and removes every other email. When a removed email looks like a public support contact, such as "contact support at [removed: email]", report its line. Never guess: the user confirms it. {#KEEP_PUBLIC_CONTACT}
- **Facts:** dates, numbers, settings and test results that are not secrets. {#KEEP_FACTS}

## Options

Who reads the wiki decides which contact details stay. A wiki starts private. A builder makes it public in `rules.on` in `wiki.config.json`. The other options are a team's choice. Two of them read a host list from `redaction` in `wiki.config.json`.

Pick one: `WIKI_PRIVATE`, `WIKI_PUBLIC`

| Option | Builds on | Rules out | Rule |
|---|---|---|---|
| `WIKI_PRIVATE` | | `WIKI_PUBLIC` | Only the team reads the wiki. Names stay. |
| `WIKI_PUBLIC` | `REDACT_INTERNAL_LINK`, `REDACT_CUSTOMER_IDS` | `WIKI_PRIVATE` | Anyone may read the wiki. Keep people's names: a public reader needs to know who wrote, said or decided what. Remove every contact detail of a person, work ones too. |
| `KEEP_WORK_EMAILS` | `WIKI_PRIVATE` | | The wiki is a directory, so a person's work email stays. Pass 1 keeps an email at the domains in `redaction.workEmailDomains`. Remove a personal email at any other domain. |
| `REDACT_INTERNAL_LINK` | | | Remove a link an outsider cannot open without the team's login, such as a ticket, a team wiki page or a shared drive file. Pass 1 removes links to the entries in `redaction.internalHosts`: a host, or a host and path such as `github.com/example-org` when the host itself is public. For each other internal host or path you find, name it in your report, never the full link, so a builder can add it to the list. When you cannot tell whether a link is internal, hold the source. |
| `REDACT_CUSTOMER_IDS` | | | Remove an identifier that points to one customer, such as an account number, a device serial or a site ID. Judge it by what it points to, not by its format. Keep an ID for a product, a model or a test. A knowledge area's `decisions.md` may list the ID formats its sources use. |
| `PEOPLE_FILE` | | | `people.md` lists each person's name, other names, organization and role, and `add start` prints it. Use it to tell who is who. Names stay. Report each person the source names that the file does not list, so a builder can add them. |
| `REDACT_CHAT_NOISE` | | | In a chat source, remove jokes and banter. Keep facts, decisions, questions, owners, dates and test results. |

## Placeholder

A removed value becomes `[removed: <kind>]`. The kind is a few lowercase words, such as `[removed: home address]`. The value itself is never written anywhere else, including the agent's report.

## Hold

A source is held when redaction cannot make it fit for the wiki. A held source moves to its knowledge area's Git-ignored `held/` folder, with the reason in `held/HELD.md`.

- **Sensitive as a whole:** the source is mostly about a detail `REDACT_PRIVATE` removes. {#HOLD_SENSITIVE}
- **Nothing left:** after redaction the source says nothing useful. {#HOLD_EMPTY}
- **Unsure:** the agent cannot tell whether a detail is private. The reason says what it is unsure about, never the value. {#HOLD_UNSURE}

A hold should be rare. Frequent holds mean the person adding sources needs help choosing them.

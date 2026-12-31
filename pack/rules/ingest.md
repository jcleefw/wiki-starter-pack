# Ingest rules

What an agent does to turn sources into pages. `node scripts/rules.mjs print ingest` prints them, and the agent that writes pages follows what it printed. A knowledge area's own page rules sit in its `decisions.md` and add to these.

The default page style is flat: every page sits in the knowledge area's `pages/` folder, and the pack fixes no page kinds.

## Read

- **Sources are read-only:** never edit or delete a file in `sources/`. To change a fact, a person adds a new source. {#INGEST_SOURCES_READONLY}
- **Read what changed:** read the sources named for this run, the knowledge area's `decisions.md`, and the pages the new facts touch. Read every other page only to check for a contradiction. {#INGEST_READ}

## Write

- **One fact, one sentence, one footnote:** a fact cites the one source file that states it, as `[^n]` in the text and `[^n]: sources/<file>` at the end of the page. {#INGEST_FOOTNOTE}
- **Only what a source states:** never infer, and never fill a gap from memory. Name who said or did a thing only as the source does, and leave it out when the source does not say. What no source answers goes under `## Open questions`, as a question and not as a fact. When a later source answers a question, write the answer as a fact and drop the question. {#INGEST_ONLY_SOURCED}
- **Contradictions stay visible:** when two sources disagree, the page shows both with their footnotes and picks neither. {#INGEST_CONTRADICTION}
- **Keep placeholders:** write `[removed: <kind>]` exactly as the source has it, and never guess the value. {#INGEST_PLACEHOLDER}

## Start a page

- **Front matter:** a page starts with front matter that holds `title`, `summary`, `created` and `updated`. The `summary` is one line on what the page answers. `created` is set once, and `updated` changes each time an ingest changes the page. Both dates use `timestamps.format` and the day the run starts. {#INGEST_FRONT_MATTER}

## Place

- **A fact has one home:** write it on the page of the thing it is about, and link from other pages. Never copy it. {#INGEST_ONE_HOME}
- **One page for one thing:** name the file after the page title, in lowercase with hyphens, such as `rate-limits.md`. Before a new page, look for an existing page on the same thing under another name. {#INGEST_ONE_PAGE}
- **Name the kinds the sources show:** a page kind is a group of pages that share a shape, such as a vendor or a procedure. On the first ingest, write the kinds you used and what each holds as rows under a `Page kinds` topic in the knowledge area's `decisions.md`. Add the heading and list it on the Topics line if it is missing. A later ingest uses the kinds, and a new kind needs a new row. {#INGEST_KINDS}
- **Dates:** follow [dates.md](dates.md). The Date column of a row in `decisions.md` takes a date only, such as `2026-12-31`, with no time. {#INGEST_DATES}

## Finish

- **Run the check:** run `node scripts/check.mjs`, and fix what it reports until it exits 0. {#INGEST_CHECK}
- **Leave the lists to scripts:** never write `index.md` or `log.md` by hand. {#INGEST_LISTS}

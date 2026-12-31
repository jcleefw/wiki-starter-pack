# Ingest rules

What an agent does to turn sources into pages. `node scripts/rules.mjs print ingest` prints them, and the agent that writes pages follows what it printed. A knowledge area's own page rules sit in its `AGENTS.md` and `decisions.md` and add to these.

The default page style starts flat: every page sits in the knowledge area's `pages/` folder, and the pack fixes no page kinds. The first ingest writes the kinds and the folders into the knowledge area's `AGENTS.md`, its schema. Every ingest after it follows that schema.

## Read

- **Inputs:** read the sources named for this run, the knowledge area's `AGENTS.md` and `decisions.md`, and the pages the new facts touch. Read other pages only to check for a contradiction. {#INGEST_READ}
- **Sources are read-only:** never edit or delete a file in `sources/`. To change a fact, a person adds a new source. {#INGEST_SOURCES_READONLY}

## Write the schema on the first ingest

When the knowledge area's `AGENTS.md` has no schema, write it before any page. A later ingest changes the schema first, then the pages.

- **What it holds:** the page kinds (what each holds and must not hold), the folder of each kind under `pages/`, the front matter fields beyond the four every page has, the link types, and a folder tree. A kind may stay directly in `pages/`. {#INGEST_SCHEMA}
- **Numbered placement rules:** write the rules in the order an agent applies them, such as "a fact about a topic that has a page goes on that page". Name a rule for each case the sources showed. {#INGEST_PLACEMENT}
- **Folders come from the schema:** make a folder only when the schema names it. A new folder is a new schema row first. {#INGEST_FOLDERS}

## Write the pages

- **Front matter:** a page starts with front matter that holds `title`, `summary`, `created` and `updated`. The `summary` is one line on what the page answers. `created` is set once, and `updated` changes each time an ingest changes the page. Both dates use `timestamps.format` and the day the run starts. {#INGEST_FRONT_MATTER}
- **One fact, one sentence, one footnote:** a fact cites the one source file that states it, as `[^n]` in the text and `[^n]: sources/<file>` at the end of the page. {#INGEST_FOOTNOTE}
- **Only what a source states:** never infer, and never fill a gap from memory. Name who said or did a thing only as the source does, and leave it out when the source does not say. What no source answers goes under `## Open questions`, as a question and not as a fact. When a later source answers a question, write the answer as a fact and drop the question. {#INGEST_ONLY_SOURCED}
- **Contradictions stay visible:** when two sources disagree, the page shows both with their footnotes and picks neither. {#INGEST_CONTRADICTION}

## Place a fact

- **A fact has one home:** write it on the page of the thing it is about, and link from other pages. Never copy it. {#INGEST_ONE_HOME}
- **A link is not a home:** a hub, an index or a list that only links to the page holding a fact does not count as a home. {#INGEST_LINK_NOT_HOME}
- **A newer fact replaces an older one:** show the latest. Keep the old one only where the schema says history matters. {#INGEST_SUPERSEDED}
- **One page for one thing:** name the file after the page title, in lowercase with hyphens. Before a new page, look for an existing page on the same thing under another name. {#INGEST_ONE_PAGE}

## Keep and finish

- **Keep placeholders:** write `[removed: <kind>]` exactly as the source has it, and never guess the value. {#INGEST_PLACEHOLDER}
- **Dates:** follow [dates.md](dates.md). The Date column of a row in `decisions.md` takes a date only, such as `2026-12-31`, with no time. {#INGEST_DATES}
- **Run the check:** run `node scripts/check.mjs`, and fix what it reports until it exits 0. {#INGEST_CHECK}
- **Leave the lists to scripts:** never write `index.md` or `log.md` by hand. {#INGEST_LISTS}
- **Report back:** list the files written, the check result, the three facts hardest to place, and each place the schema left you guessing. {#INGEST_REPORT}

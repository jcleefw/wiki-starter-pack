# Synthetic client project

Made-up client sources with known plants: private details to redact, a source to hold, and facts that conflict. A run compares the wiki it makes with [EXPECTED.md](EXPECTED.md).

## Run it

Runs happen outside this repo, in `../wiki-tests/`.

1. Start a wiki: `node scripts/start-new-wiki.mjs ../wiki-tests/synthetic-client --knowledge-area booking-rebuild`.
2. Add each file in [sources/](sources/) with the add skill.
3. Run the ingest skill.
4. Ask each question in EXPECTED.md with the ask skill.
5. Write the run notes in `runs/<date>.md`: each plant, what happened, pass or fail, with full paths to the run's pages and sources.

Run notes keep no copy of the run's pages. They link to them.

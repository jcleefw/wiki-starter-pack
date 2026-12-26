# Date rules

How dates are written in this wiki. The step that needs them prints them: `node scripts/rules.mjs print dates`. A knowledge area's own date rules sit in its `decisions.md` and add to these.

## Always

These prevent errors, so every wiki keeps them.

- **One format:** write a date in the format set in `timestamps.format` in `wiki.config.json`. {#DATE_FORMAT}
- **No day-month swap:** never write a date as `DD/MM` or `MM/DD`. A reader cannot tell which one it is. {#DATE_NO_SWAP}
- **Time zone named:** a source with time stamps, such as a chat export, names the zone of its stamps. Mixed zones break the order of messages. {#DATE_ZONE}

## Options

A team's taste, so each option is off until a builder lists it in `rules.on` in `wiki.config.json`. An option can build on another, which must then be on too, or rule one out.

Pick one: `DATE_STATUS`, `DATE_DIARY`

| Option | Builds on | Rules out | Rule |
|---|---|---|---|
| `DATE_STATUS` | | `DATE_DIARY` | A page states today's status. Only a decision, a commitment or an "as of" line keeps its date. A newer fact replaces the older one. |
| `DATE_FACT` | `DATE_STATUS` | | A date that is part of what a source is keeps its place, such as a proposal's filing date or a release date. |
| `DATE_TIMELINE` | `DATE_STATUS` | | A page may end with a Timeline section that lists its dated events, oldest first. The rest of the page follows `DATE_STATUS`. |
| `DATE_DIARY` | | `DATE_STATUS` | A page keeps the date on each fact and lists facts in date order, oldest first. |

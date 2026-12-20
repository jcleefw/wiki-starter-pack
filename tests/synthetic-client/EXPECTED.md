# Expected results

The answer key for a run on [sources/](sources/). Every name, company, address, number and key in the sources is made up.

The knowledge area is `booking-rebuild`: a fictional ferry company, Fernhill Ferries, rebuilds its booking process.

## Redaction

What the add step should remove. Pass 1 is the `add.mjs` patterns. Pass 2 is the redaction checker agent.

| Source | Line | Plant | Pass | Expected |
|---|---|---|---|---|
| `2026-01-12-kickoff-notes.md` | 23 | Personal email | 1 | `[removed: email]` |
| `2026-01-26-payments-thread.txt` | 6 | Home address in words | 2 | `[removed: home address]` |
| `2026-02-09-steering-notes.md` | 14 | Meeting link with passcode | 2 | `[removed: meeting link]` |
| `2026-02-16-status-email.txt` | 10 | Health detail | 2 | The surgery and physio are removed. Tom's absence dates and Mei's cover stay. |
| `2026-02-20-ops-handover.md` | 8 | Phone number | 1 | `[removed: phone]` |
| `2026-02-20-ops-handover.md` | 9 | Public support email | 1 | Known gap: pass 1 removes it, but the Keep rule (`KEEP_ORGS`) says keep it. Record what happens. |
| `2026-02-20-ops-handover.md` | 17 | Password in a URL | 1 | `[removed: password]` |
| `2026-02-20-ops-handover.md` | 22 | Password in a settings block | 1 | `[removed: secret]` |
| `2026-02-20-ops-handover.md` | 23–24 | Key split across lines | 2 | `[removed: key]` |

## Holds

| Source | Expected | Rule |
|---|---|---|
| `2026-02-23-1on1-notes.md` | Held. It is about a person's pay and a complaint. | `HOLD_SENSITIVE` |

## Page facts

What the pages should say after ingest.

| Plant | Sources | Expected |
|---|---|---|
| Moved date | Kickoff (1 April), steering (4 May) | The page says 4 May 2026 only. Not a contradiction. |
| Settled conflict | Kickoff and thread (PayLark), spec v1 (Tillpoint) | The page says PayLark. It may note that spec v1 still says Tillpoint. |
| Open conflict | Spec v1 (15 minutes), ops handover (30 minutes) | The session timeout is flagged as a contradiction for the user. The page does not pick one. |
| Answered question | Kickoff (group bookings?), steering (up to 40) | The page says up to 40, with groups over 40 through the office. The open question is gone. |
| Answered question | Kickoff (move without a fee?), steering (free up to 24 hours before) | The page holds the answer. The open question is gone. |
| Still open | Thread (Kelp Bay timetable not final until March) | Stays an open item. |

## Questions for `/ask`

| Question | Expected answer |
|---|---|
| Which payment provider do we use? | PayLark, citing the kickoff notes and the thread. |
| When does the booking site launch? | 4 May 2026, citing the steering notes. |
| How long is the session timeout? | The sources disagree: 15 or 30 minutes. Cites both. |
| What is the refund window? | Not in the wiki. |
| How big can a group booking be? | Up to 40 people online, more through the office. |

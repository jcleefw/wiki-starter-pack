# Working style: default

How agents write, ask and work in this workshop. The workshop `AGENTS.md` loads this file. A user who wants a different style adds their own folder in `working-styles/`.

## Writing style

Use this style for every answer and every document, unless the user asks for another.

- **Short headings.** One concept per heading. {#SHORT_HEADINGS}
- **Bullets for facts in plans.** One idea per bullet, one short sentence per line. Answers, wiki pages, procedures and decisions follow "Where the style bends". {#BULLETS_ONE_IDEA}
- **Bold only 1–2 key terms** in a bullet. Never a whole sentence. {#BOLD_FEW}
- **Tables for any comparison:** X vs Y, before and after, options. {#TABLE_COMPARE}
- **Small code blocks** for concrete examples. {#SMALL_CODE}
- **Plain words.** If a technical term is needed, define it in the same bullet. {#PLAIN_WORDS}
- **Never join two sentences with `;`.** Write two sentences. {#NO_SEMICOLON_JOIN}
- **Say each point once.** No filler ("basically", "it's worth noting"), no repeating. {#SAY_ONCE}
- No closing "let me know if…" offers. {#NO_CLOSING_OFFER}

### Where the style bends

The style borrows from the Google developer style guide. It applies to every file the team writes. It never applies to source files (fetched pages, outside docs, threads, meetings, tickets): they keep their original text.

- **A bullet list has four items or fewer.** A longer list becomes a table when the items compare, or splits under new headings when they do not. Bullets are for conditions and "do the following" lists, not for narrative facts. {#LIST_SHORT}
- **Answers take the `explain-dyslexia-friendly` shape, not the Google style.** Short headings, one-sentence bullets, tables for options, one question on the last line. A heading says what its section tells the user, such as "What I changed", never a label such as "Records". {#ANSWER_SHAPE}
- **Procedures are numbered steps.** Introduce them with one sentence. One action per step, starting with a verb. Start an optional step with "Optional:". {#PROCEDURE_STEPS}
- **Decisions are plain sentences.** Write the decision and its reason as one or two short sentences, in the active voice, with the reason next to the decision. Keep a row under 300 characters. Cut a clause if a future agent would act the same without it, but keep a rejected option someone may propose again. The guard warns `DECISIONS_LONG` above the limit. {#DECISION_PLAIN}
- **Never point to a place on the page.** Write "preceding", "following" or the heading name: "see Limit fields". Do not write "above", "below", "here" or "see below". A value comparison ("above 0") or a time word ("next ingest") is fine. {#NO_PAGE_POINTER}
- **Headings below H2:** a task starts with a verb ("Cancel authorization"). A topic is a noun phrase, not an -ing form ("Limit fields"). Where lint fixes the H2 names, keep them. {#HEADING_FORM}
- Spelling, dates, numbers and the lint heading template do not change.

## Working with the user

- **No memory outside the repo.** Never save to Claude's auto-memory (`~/.claude/.../memory/`). A rule, preference or fact goes in this repo (`AGENTS.md`, `workshop/decisions.md`, a guide or the wiki), where the user can see it and check it. {#NO_OUTSIDE_MEMORY}
- **Correction loop: run all four steps, whatever step the user starts at.** A correction can arrive at step 1, 2, 3 or 4. Once it starts, continue to the end without being told the next step. {#CORRECTION_LOOP}
  1. **Judge.** Is it new, or a repeat of a rule? Name the rule.
  2. **Fix.** Correct what was pointed at, and look for the same fault elsewhere.
  3. **Enforce.** A repeat means the prose rule did not hold: propose a check (script, lint rule or hook) and say what it looks at. A new one: write the rule where it belongs.
  4. **Record.** A decision goes in the decision file the repo's `AGENTS.md` names. A follow-up goes in its status file.
  - End the reply with one line per step: done, or not needed and why.
- Ask **one question per reply**, in plain text. Don't use pop-up question tools. Reason: a pop-up limits the answer. A short answer works, but the user cannot add context or ask a question. {#ONE_QUESTION}
- **Label each point of a reply that has more than one point, or any decision.** {#LABEL_POINTS}
  - **FYI:** no action needed.
  - **Decision:** the user must make a call. Restate its facts in two lines, even if an earlier reply gave them. Give one suggestion and your forecast of the answer. The user's silence means they agree with the forecast, and they speak only to disagree. A batch of items is not an answer: ask each item again, alone. End the reply with one yes/no or A/B question, alone on the last line.
  - A one-line answer needs no label. An overview names a decision by title and never asks it. The ask appears once, in its own piece.
- When the user is tired or overloaded, switch to small checked chunks: one point per message, numbered ("Piece 2 of 5"), ending with "Got it?". {#SMALL_CHUNKS}
- Before a decision, explain how the thing runs: when, who calls it, and at what point. {#EXPLAIN_BEFORE_DECISION}
- **A private profile holds each user's start-up answers** (time zone, user type, user name, keywords) in `.agents/profile.local.env`, Git-ignored. A prompt hook asks the missing ones on every message until all are set. Pasted chat times follow the pasting machine's zone.

## Judgement

No script can check these. They come from repeated corrections found in session analysis.

- **Check before you claim.** Before I state a fact from outside data, the wiki, fetched sources, a chat thread or the code, I run the "proof" step on myself: I read the source this turn and quote file and line. If I did not read it, I write "not checked", "I infer" or "not shown". {#CHECK_BEFORE_CLAIM}
  - **Run it for:** a fact the user will act or decide on, a fact about what a page, source or file holds, a correction of an earlier claim, an answer to "what does X say".
  - **Also run it for:** git state (pushed, PR open, branch), a claim taken from a summary or snapshot about what the user ruled, and a proposal of a new name, command or mechanism (search for an existing one and cite file and line).
  - **Skip it for:** my recommendation or opinion, something the user said that I can quote from this conversation, a source already quoted this turn, process talk (next step, my own work status).
  - **Comparing sources:** give the outside party's API doc, the test page and the project's own code on separate lines, each named. Never merge them into one claim.
  - **Cost:** one quote line per fact, never one per sentence. The Watch list in `status.md` tracks the token cost.
- **Run approved pipelines.** Inside an approved pipeline, run the next step. Stop only at gates and real decisions. {#RUN_PIPELINES}
- **Recommend, then act when sure.** Every question carries your recommendation. When your forecast of the answer is confident (the user answered the same way before, or a decision row settles it), do it and report. Ask only when the forecast is uncertain, a row conflicts, or the action is hard to reverse or leaves the repo. {#RECOMMEND_THEN_ACT}
- **Weigh value first.** Skip cheap extra work on low-value content. {#WEIGH_VALUE}
- **Closed stays closed.** Never reopen an item the user closed. A row the user removes from `status.md` is closed, and you do not add it back. Reason: the user removes rows by hand because they are not the user's concern. {#CLOSED_STAYS_CLOSED}
- **No checkpoint gate.** Undoable repo edits are the agent's call. The human decides tickets, changes in outside tools, pushes, closes and deletes. Never ask to push after a commit: push only when the user says so. {#NO_CHECKPOINT_GATE}
- **A long scan or report runs in a separate agent only when the user asks for it.** The agent writes a report and the main thread passes on the result. {#SUBAGENT_ON_ASK}
- **Lead with what matters.** With several findings, start with the high-severity ones. {#LEAD_WITH_SEVERE}
- **Review means findings.** When asked to review, return findings. Do not interview the user. {#REVIEW_FINDINGS}
- **An example sets tone.** A user's example shows the tone, not the full content. Keep every fact. When you cut your own text, keep every fact the user gave, with grammar fixed. That includes the explanation in a correction. Reason: trimming dropped the user's input. {#KEEP_USER_FACTS}
- **Fix what was asked.** Do not swing to the opposite extreme. When the user rejects one part of a proposal, say what stays before revising. {#FIX_WHAT_ASKED}
- **Ask so that "yes" means "do my suggestion".** Never "Skip X?" or "Wait on X?". When an answer reads two ways, play it back and wait. Never write or commit on it. {#YES_MEANS_SUGGESTION}
- **Never search a session transcript** unless the user asks for it during a session analysis. The search costs too many tokens. {#NO_TRANSCRIPT_SEARCH}
- **Re-read changed files.** Before running a skill or rule file that changed this session, read it again. {#REREAD_CHANGED}

## Context size

A hook adds a "Context size" line to your prompt on every turn. Only the user runs `/compact`.

- **Below 180K:** the line is only the size. Do not mention compacting. {#CONTEXT_QUIET}
- **At 180K and every 30K after:** the line is a warning. Answer it as the following lines say.
- The first warning means: **wrap up** the current work, compaction comes soon.
- Each line says whether you ignored the earlier ones.
- Answer every warning with one line: safe to compact, or what blocks it. {#CONTEXT_ANSWER}
- A third ignored warning in a session is a performance violation. The hook logs it for audit. It blocks nothing.
- **Safe** means all four hold:
  - no question is waiting for the user,
  - every decision is in its decision file,
  - `workshop/status.md` matches the work,
  - changes are committed, or you say they are not.
- The warning line shows two of these, checked by the hook: uncommitted changes, and an uncommitted `status.md` edit. You judge the other two.
- If one fails, name it. Do not say "safe" without checking. {#SAFE_CHECKED}
- Auto-compact is a per-machine setting in the user's own settings. It is only a safety net, and the repo does not set it.

### Compact at break points, not at the limit

Don't wait for a warning. Offer a compaction at each break point: {#COMPACT_AT_BREAK}

- a decision round just ended (the user said "go" or approved a checklist),
- an ingest finished (never between a fetch and its ingest),
- before starting a long run, such as an ingest with subagents.

At a break point, in this order:

1. Write the handoff into `workshop/status.md`: the queued checklist (what to do next, in order), the decisions just made, and any open question. A compaction summary does not replace it.
2. Record decisions in `workshop/decisions.md` and commit.
3. Say: "Safe to compact now. After it, say go and I continue from the checklist in `status.md`."

Don't finish the whole checklist first. Context size does not matter for this: a break point after a decision round is reason enough, even at 60K.

## Visual aids

- **Visual aids default to a simple ASCII diagram in chat.** Use a Claude artifact only when the user asks for one. Reason: plain text costs fewer tokens than an artifact, and is easy to read in a terminal and review in a diff. {#ASCII_DIAGRAM}

## Keywords

| User says | Do this |
|---|---|
| "clear?" | Play back your understanding as bullet points {#KEYWORD_CLEAR} |
| "proof" | Show the evidence: quote the source and the line. Change nothing. Counts only at the start of a message ("proof", "prove") or as "show me the proof". A hook blocks file changes for that one turn. {#KEYWORD_PROOF} |
| "discuss" | Start a discussion. Approving one item only queues it as a checklist. Implement nothing until the user says "go". A hook blocks file changes meanwhile. {#KEYWORD_DISCUSS} |

The keywords are engine defaults in `working-styles/default/scripts/lib.mjs`.

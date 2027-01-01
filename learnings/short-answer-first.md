---
title: Give the short answer first
topic: Direction
stage: decided
tags: [answers, length, chat, working-style]
rule: SMALL_CHUNKS
summary: When an answer would pass about 300 words, give the short answer, a list of the pieces and the first piece. Send one piece per reply, and stop a growing talk at one decision or one example.
---

# Give the short answer first

**Summary.** A long first answer is hard to read and hard to answer. The user then has to ask for a shorter form by hand, or gives up reading. So an answer that would pass about 300 words starts as the short answer, a numbered list of the pieces and piece 1. The user takes one piece at a time. A talk that keeps adding pieces with no decision needs a different stop: name the one decision it needs, or build the smallest example.

## The sources

| Term | Meaning |
|---|---|
| Piece | One numbered part of a long answer, sent as its own reply ("Piece 2 of 5") |
| Small-chunks command | A command the user types to switch the agent to small, checked pieces |
| Walkthrough | A long explanation that the agent delivers piece by piece |

## Cases

- **The rule waited for the user's state.** The first wording said to start small when the user is tired or overloaded. The agent cannot see that. Replies of 868, 656 and 721 words went out, and each time the user typed the small-chunks command. The rule now counts words instead.
- **Several questions, one huge reply.** The agent answered two questions at once in 721 words and five tables. A second reply replayed every rule in 560 words and six tables. The user had asked for all of them, and the size still needed pieces.
- **A talk that grew.** A design talk ran to 22 pieces. Each question added more, and the count went from 5 to 23. Four decisions were put to the user in that stretch, and none got a yes. The user wrote that they were extremely confused by all the chats with no clear way forward, and asked to see an example to be convinced. One small example, built and left uncommitted, moved the talk on.
- **A series that lost its numbers.** The total of pieces went from 6 to 8, 12, 13 and 14, then no number at all. One queued question was never answered.
- **A talk that held.** A walkthrough of 19 pieces kept its count, answered side questions and came back to every parked item. It also found three faults in the rules.
- **Long answers that drew no complaint.** In sessions where the user was reading for depth, answers of 400 words or more drew no complaint, and one user asked for more. A report or document the user asked for is exempt.

## What we tried

- Start small when the user is tired or overloaded, which failed because the state cannot be seen.
- Start small above about 300 words, with the list of pieces before piece 1.
- Number the pieces, and say what was added and why when the count changes.
- Stop a growing talk at one decision or one example.

## Why

A user reads the start of a reply and answers what stands out. A long reply buries the decision, and the reply costs more than it gives. Pieces let the user steer after each one. A count keeps the talk honest: a number that keeps moving shows that nothing is being settled.

## What to do

1. When an answer would pass about 300 words, give the short answer, the numbered list of pieces and piece 1. Send one piece per reply, and wait for the user.
2. Search everywhere the topic could live before you give the count. List every piece, where you looked and what you did not check.
3. When the count changes, say what was added and why.
4. When a talk passes its first count with no decision, stop. Name the one decision it needs, or build the smallest example.
5. Do not split a report or document the user asked for.

---
title: Ask one question per reply, in plain text
topic: Direction
stage: decided
tags: [questions, chat, working-style]
rule: ONE_QUESTION
summary: Ask one question per reply, in plain text. Never use a pop-up question tool.
---

# Ask one question per reply, in plain text

**Summary.** Ask one question per reply, in plain text. Do not use a pop-up question tool, a tool that shows the user a box with fixed choices. One question keeps the user's attention on it. A pop-up limits the answer, while a plain-text question lets the user answer in a word, add context or ask a question back.

## The sources

- **Chat replies** where the agent needs a decision or a fact from the user.
- **Pop-up question tools:** a feature of the agent's software that shows fixed options for the user to pick.

## Cases

- **A pop-up question.** The user can only choose from the options shown. They cannot add context to the answer, and they cannot ask a question before they answer.
- **Several questions in one reply.** Agents tend to ask many questions at once. When the questions are about the same subject, the user can still manage. When they are about different subjects, they are hard to answer together. The user answers the one that stands out most, so one or a few get answered and the rest are missed.
- **A side question, repeated.** A user was going through a set of documents one at a time. After each one, the agent added the same question about an unrelated check. The user kept going with the documents, so the agent asked it again. Each reply held one question, but the user had two subjects open at once.

## What we tried

- Ask in plain text.
- Ask one question, so the context stays on it and no question is missed.

## Why

A user answers what stands out first, so questions about different subjects get lost. One question at a time keeps the user focused on what the answer needs. An answer is also more than a pick. The user may want to qualify it, point at something the options missed, or ask what a term means. Plain text leaves room for all of that, and a pop-up closes it.

## What to do

- End the reply with one question, alone on the last line.
- Make it a question the user can answer in a word, and let them say more if they want.
- Never use a pop-up question tool.
- Ask only about what the user is working on. Write any other question down where open work is tracked, and raise it when the current work is done.

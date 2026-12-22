---
title: A settled taxonomy: how the repo picks its terms
topic: Direction
stage: decided
tags: [taxonomy, naming, knowledge-area]
rule: none
summary: The repo gives each thing one fixed term, chosen so it does not clash with a common word. "Knowledge area" instead of "scope" is the first case.
---

# A settled taxonomy: how the repo picks its terms

**Summary.** The repo keeps a settled taxonomy: one fixed word for each thing in the wiki, chosen so it does not clash with a common term. The first case is the part of a wiki, which was first called a scope. Client sources use "scope" for project boundaries, as in "scope of work" or "out of scope for phase 1", and an agent could misread that as the folder. After comparing other words, the user chose "knowledge area". The full name is the term. A user may say "area", and the agent asks only when it is unclear which thing is meant.

## The sources

- Client sources: they say "scope" for what a project covers.
- The repo's own terms: knowledge area, role, source, page.

## Cases

The part of a wiki, called a knowledge area:

- **"Scope" in sources.** "Scope of work" and "out of scope for phase 1" read like the folder's name. An agent could confuse the two.
- **Keep "scope" with a reserved-word rule and check.** The clash with client sources never goes away.
- **A compound name.** A search for "scope" still matches it, and agents shorten long names back to "scope".
- **A rare single word.** "Wing" was the agent's pick, because it is rare in client documents. The user could not relate to it. "Shelf" is out because "shelved" means paused. "Realm" is common in login systems. "Area", "domain", "space" and "workspace" are common in business documents and tools.
- **"Knowledge area" is itself used elsewhere.** Project management guides use it for their own topics. It was still chosen, with the full name as the term.

## What we tried

- Keep the word and guard it with a check.
- A compound name, and a rare single word.
- "Knowledge area" in full, with "area" accepted when the meaning is obvious.

## Why

A taxonomy only helps when each word has one meaning. A common word has several, and sources will use the others. The full name is longest and hardest to confuse, and a user's shorthand costs one question only when it is unclear.

## What to do

- Use the repo's term, never a common word it replaced. Use "knowledge area" in folders, files, rules and replies.
- Accept "area" from a user when it is obvious. When it is unclear which thing they mean, ask.
- Before adding a term, check that it is not a common word that already means something else.
- When someone proposes scope, wing, domain or knowledge, link this story.

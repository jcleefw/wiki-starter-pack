---
name: what-are-you-suggesting
description: Re-answer the last reply in the decision shape: each point labelled FYI or Decision, the context restated, one suggestion, one ask. Use when the user types /what-are-you-suggesting, or when a reply left them unsure what is being suggested or what they must decide.
metadata: { layer: engine }
---

# what-are-you-suggesting

Repairs the last reply.

## The shape

Every point carries a label, in this order:

1. **Label:** **FYI** (no action needed) or **Decision** (the user must make a call). Put it first.
2. **Context:** for a Decision, restate the facts it depends on in two lines. Do this even if an earlier reply gave them. The user may not have the earlier reply in view.
3. **Suggestion:** one sentence with the recommendation.
4. **Ask:** one yes/no or A/B question, alone on the last line of the reply. Never put the ask in an overview or earlier in the reply.

An FYI point has a label and its content only. It carries no ask.

## When the user types the command

1. Take the last reply. Do not add new points, and do not change the earlier answer.
2. Label each point FYI or Decision.
3. Give every Decision its two-line context.
4. State the one suggestion.
5. End with one ask. If the last reply held several questions, keep the one that decides the next step and say the rest are queued.

## Rules

- A statement with no direction is a failure. Say whether it needs a call or not.
- A question that was listed in an overview is restated with its context where it is asked.
- Plain words. Short bullets. No prose paragraphs.

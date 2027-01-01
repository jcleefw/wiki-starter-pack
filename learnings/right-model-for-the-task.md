---
title: Pick the model that fits the task
topic: Direction
stage: decided
tags: [model, cost, tokens, agents, experiments]
rule: none
summary: An agent with no model named runs on the main chat's expensive model, and the waste is silent. Name a cheap model before a run starts, keep the expensive one for judgement, and let a hook ask when an agent would start on it.
---

# Pick the model that fits the task

**Summary.** The main chat runs on an expensive model. An agent that is not told a model takes the same one, so a test run or a fetch costs as much as the hard work. No one sees it until the bill. The fix has three parts. Name a cheap model before a run starts. Keep the expensive model for tasks that need judgement. Let a hook ask the user when an agent would start on an expensive one. The hook watches agents, workflows and headless runs, so the main chat can still waste tokens by doing cheap work itself.

## The sources

| Term | Meaning |
|---|---|
| Main chat | The conversation the user types in. It runs on Opus. |
| Agent | A helper that one task hands work to. Its model is the one passed, the one in its definition, or the main chat's. |
| Expensive model | Opus, or any model the model guard matches as dear |
| Model guard | A hook that asks the user before an agent starts on an expensive model. It is a personal option. |
| List price | A model's published price per token, with no discount |

## Cases

- **Ten agents, no model named.** A session started ten agents without naming a model, so all ten ran on Opus. They cost about $77 of the session's $109 at list prices. They rebuilt the wiki, and the user had wanted the raw files. Two network drops then reloaded about $18 of it. The cost came from the model, the task and the retries together, and the report does not split the three.
- **The same order three times.** A user ordered a cheaper model to fetch and redact, and said not to use Opus. No file held the order. The user had to ask again two days later, when an experiment started in the main chat, and again the day after.
- **A test run on an unknown model.** A second test ingest started with no model named. The user asked which model the run used for which task. The agent said it had set none. The export shows it ran on Sonnet, and the model could have been looked up. Both runs used the same model, so the rerun tested the new rule text and not the model.
- **What a cheap model did.** After the order, all thirteen agents in one long session ran on Haiku, and the user gave no further order in that session. Those agents read about 5.1M cached tokens, and the main chat read about 81.5M. The main chat, holding a long conversation, read far more than all the agents together. The guard cannot see that.
- **A task that is cheap on purpose.** The second redaction pass reads one copied source for private details the patterns miss. Its agent is pinned to `haiku`, because redaction is cheap work. The decision rejects forcing one model on every agent, because that would override the pin.
- **Not recorded:** what a cheap model got wrong, and a start that the guard stopped in a live session.

## What we tried

- A cheap model as the default for agents and headless runs.
- A hook that asks the user before an expensive start, with a model variable set and forks denied. A fork always runs on the main model. Story: [when-a-rule-needs-a-script](when-a-rule-needs-a-script.md).
- A model named in an agent's definition, for a task that is cheap by nature.
- One model for every agent. Rejected.

## Why

Cost follows the model, not the task. A small task on an expensive model costs the same per token as a hard one, and experiments run often and teach little each time, so they are the cheapest place to save.

The default is silent. An agent that is told nothing takes the main model, and the user learns of it from the bill or by asking. A preference said in a chat is gone the next day, which is why the same order came back three times. A decision row and a hook hold it where the agent reads it.

The hook has limits. A model pinned in a plugin agent's definition passes. A workflow run by name or path is not seen, and neither is `claude -p` inside a script file. The main chat doing work itself is not an agent, so it passes too. Keep the chat short as well: see [offer-to-compact](offer-to-compact.md).

## What to do

1. Name the model in the reply before an agent or a test run starts.
2. Start on a cheap model. Move up only when the task needs judgement.
3. Pin a model in an agent's definition when its task is cheap by nature.
4. When the user orders a model, record it in a decision row, so the order does not need repeating.
5. When unsure which model ran, look it up. Never say it is unknown.
6. Turn on the model guard, set a model for every agent and deny forks.
7. Do not force one model on every agent.

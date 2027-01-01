---
title: Pick the model that fits the task
topic: Direction
stage: decided
tags: [model, cost, agents, hooks, experiments]
rule: none
summary: Run cheap work on a cheap model and keep the expensive model for judgement. A hook asks before an agent starts on an expensive one, because an agent inherits the main chat's model unless something stops it.
---

# Pick the model that fits the task

**Summary.** The main chat runs on an expensive model. An agent, a fork or a headless run that is not told otherwise runs on the same one, so an experiment costs as much as the real work. The workshop picks a cheap model by default and keeps the expensive one for tasks that need judgement. A hook asks the user before an agent starts on an expensive model. A task that is cheap by nature, such as the second redaction pass, is pinned to a cheap model in its agent definition.

## The sources

| Term | Meaning |
|---|---|
| Main chat | The conversation the user types in. It runs on Opus. |
| Agent | A helper that one task hands work to. Its definition may name a model. |
| Fork | An agent that copies the main chat. It always runs on the main chat's model. |
| Expensive model | One whose name matches `opus`, `fable`, `mythos` or `best` in the model guard |
| Model guard | A hook in the default working style that asks the user before an agent starts on an expensive model. It is a personal option. |

## Cases

- **An experiment that inherits the main model.** The decision says the main chat runs on Opus and experiments must not inherit it. Without a default, each test run would start on the expensive model.
- **A fork cannot pick.** A fork runs on the main model whatever is set, so the workshop denies forks. The `Explore` and `Plan` agents also ignore the default model variable, so the hook asks for a model on them.
- **A task that is cheap on purpose.** The second redaction pass reads one copied source for private details the patterns miss. Its agent is pinned to the cheaper `haiku` model, because redaction is cheap work. One option was rejected: forcing one model on every agent, because it would override that pin.
- **The hook does not see everything.** A model pinned in a plugin agent's definition passes. A workflow run by name or path is not seen, and neither is `claude -p` inside a script file. If the hook fails, it prints nothing and lets the call through.
- **Not recorded:** a cost figure, a task that a cheap model got wrong, and a start that the hook stopped in a live session.

## What we tried

- A cheap model as the default for agents and headless runs.
- A hook that asks the user before an expensive model, with the variable set and forks denied.
- A model named in an agent's definition, for a task that is cheap by nature.
- One model for every agent. Rejected, because it overrides the redaction agent's pin.

## Why

Model cost follows the model, not the task. A small task on an expensive model costs the same per token as a hard one. Experiments run often and teach little each time, so they are the cheapest place to save.

A written preference is not enough, because the default is silent: an agent that is not told a model takes the main one, and no one notices until the cost shows. A hook turns that silent choice into a question. This is the same shape as the branch switch: the choice comes first, and the script makes it visible. Story: [when-a-rule-needs-a-script](when-a-rule-needs-a-script.md).

A hook can miss a path, so the default and the agent's own pin still matter.

## What to do

1. Start with a cheap model. Move up only when the task needs judgement.
2. Pin a model in an agent's definition when its task is cheap by nature.
3. Set a model for every agent, and deny forks, so none inherits the main one.
4. Turn on the model guard so an expensive start asks first.
5. Do not force one model on every agent.
6. When you change the guard, state what it cannot see.

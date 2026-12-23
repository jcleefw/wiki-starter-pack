---
title: Every rule has one name
topic: Direction
stage: decided
tags: [rules, names, checks, stories]
rule: RULE_ID_TAG
summary: A rule with a check is named by the code its check prints. A rule with no check gets a tag at the end of its line.
---

# Every rule has one name

**Summary.** Every rule has exactly one name, so a story can find its rule. A rule that a script checks is named by the code the script prints when it fires, such as `NO_MAIN_COMMIT`. A rule that no script checks gets a tag at the end of its line, such as `{#RULE_NAME}`. The story's `rule:` line holds that one name.

## The sources

- **The rules:** the instructions in the files agents follow. Each has a story that explains why it exists.
- **The checks:** scripts that test a rule. When one fires, it prints an error with a code, for example `ERROR NO_MAIN_COMMIT` when someone commits on the main branch.
- **A story's `rule:` line:** a line at the top of the story that names the rule it explains.

## Cases

- **Two names for one rule.** A rule had a check and also a tag. The check printed one name and the tag said another, so a reader could not tell which one the story's `rule:` line should hold.
- **One code for two rules.** One check code fires for two rules that are close in meaning. That makes the code a poor name for either, so each rule keeps one name and the check's message says what went wrong.

## What we tried

- A tag on every rule, with each check printing the same tag. It would rename codes that already say what failed.
- A second name printed by each check. It adds a name to a rule that already has one.
- Both were set aside. One name per rule, from the check when there is one, is enough.

## Why

A story must find its rule from one name. A check's code is already a name, so a tag beside it only makes a second one. A rule with no check has no code, so it needs a tag to be named at all.

## What to do

1. For a rule with a check, use the code the check prints as the rule's name. Add no tag.
2. For a rule with no check, end its line with a tag, such as `{#RULE_NAME}`.
3. Put that one name in the story's `rule:` line.
4. When a check is added to a rule that has a tag, remove the tag, so the rule keeps one name.
5. To find a name's home, search the instruction files for the tag and the scripts for the code.

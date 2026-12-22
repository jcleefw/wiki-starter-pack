---
title: Every rule has one name
topic: Direction
stage: decided
tags: [rules, names, checks, stories]
rule: RULE_ID_TAG
summary: A rule with a check is named by the code its check prints. A rule with no check gets a tag at the end of its line.
---

# Every rule has one name

**Summary.** Every rule has exactly one name. A rule with a check is named by the code its check prints. A rule with no check gets a tag at the end of its line, such as `{#RULE_NAME}`. A story's `rule:` key holds that name.

## The sources

- The rules in the instruction files, each with a story that explains it.
- The checks in the scripts, which print a code when they fire.
- A story's `rule:` key, which points back at its rule.

## Cases

- **Two names for one rule.** A rule had a check and also a tag. The check printed one name and the tag said another. A reader could not tell which one a story's `rule:` key should hold.
- **One code for two rules.** One check code fires for two rules that are close in meaning. That makes the code a poor name for either, so the rule keeps one name and the check's message says what went wrong.

## What we tried

- A tag on every rule, with each check printing the same tag. It would rename codes that already say what failed.
- A second name printed by each check. It adds a name to a rule that already has one.
- Both were set aside. One name per rule, from the check when there is one, is enough.

## Why

A story must find its rule from one name. A check's code is already a name, so a tag beside it only makes a second one. A rule with no check has no code, so it needs a tag to be named at all.

## What to do

1. For a rule with a check, use the code the check prints as the rule's name. Add no tag.
2. For a rule with no check, end its line with a tag, such as `{#RULE_NAME}`.
3. Put that one name in the story's `rule:` key.
4. When a check is added to a rule that has a tag, remove the tag, so the rule keeps one name.
5. To find a name's home, search the instruction files for the tag and the scripts for the code.

---
title: A team's choices live in the config file
topic: Direction
stage: decided
tags: [config, settings, scripts, options, wiki]
rule: none
summary: Keep each choice a team may change in one settings file that the scripts read and check. A rule says what a setting means and never repeats its value, and every key needs a reader.
---

# A team's choices live in the config file

**Summary.** A starter pack holds rules that suit every team and choices that suit only one, such as the date format or who reads the wiki. The choices go in one settings file, `wiki.config.json`, that the scripts read and check. A rule says what a setting means and points to it. It never writes the value, so changing a choice is one edit in one place. Each key needs a script that reads it, a default and a check. A rule or a decision that names a key needs the key to exist.

## The sources

| Term | Meaning |
|---|---|
| Pack | The starter files a team's wiki begins from |
| Config file | `wiki.config.json` at the wiki's root. It holds the date format, the rule options that are on, the redaction host lists and the context-size warning sizes. |
| Option | A rule a team turns on by listing its ID under `rules.on` in the config file. It is off until then. |
| Pass 1 | The first step of redaction: a script that removes contact details by pattern, before an agent reads the text |
| Builder | The role that may change setup files, including the config file |

## Cases

- **A typo caught at the door.** The date format is a string such as `YYYY-MM-DD`. The check refuses a format that leaves out the year, month or day, or that holds a letter outside the tokens, so "hh:mm" fails at once. Without the check, every later date would be written wrong with no warning.
- **An option on with nothing to use.** Keeping work emails needs a list of the team's work domains. When the option is on and the list is empty, the script stops and says a builder must list the domains. Nothing is removed or kept by guess.
- **A host list too coarse to use.** The first redaction test left fifteen links to a private organization because a host entry could name only a whole host, and the host itself was public. Host entries may now carry a path, so the team lists the organization and not the site. A team's choice has to be expressible in the config, or it goes back into a rule that an agent judges.
- **A decision that named a key the file lacked.** A decision said a team switches its page style by changing a key in the config file. The shipped config had no such key, and the pack's own map told a reader the style was set there. A reader looking for the switch finds nothing. Not recorded: who was to add the key.
- **A key nothing reads.** The config holds `subjectKind`. The only code that touches it fills in a default and checks that it is a non-empty string. No other script or rule uses it. A decision keeps it. Its use was raised as an open point in one session and recorded nowhere.
- **Sizes that depend on the machine.** The context-size hook warns at a size in tokens that suits a window of about 200K. A model with a smaller window needs smaller numbers. The size comes from an environment variable first, then the config file, then a default, so a machine can override a team's choice without editing it.

## What we tried

- One file for every choice, read through one loader that fills missing keys with defaults and throws on a bad value.
- Options as a list of IDs, so turning one on is one line. The guard refuses two options that clash, or one whose base is off.
- Rules that cite the key, such as "write a date in the format set in `timestamps.format`", and never the format itself.
- A check on a value's shape, and not only that a key exists.

## Why

A choice written into a rule is in many places after a few months, and changing it means finding them all. A choice in a settings file is changed once. A script can check a setting, so a typo stops at the door instead of spreading. Setup is also the builder's to change, so one file shows where a builder works and where a maintainer must not.

A key that nothing reads, or a rule that names a key that is missing, is the same fault from two sides: the file and the text about it have drifted apart, and a reader trusts the text.

## What to do

1. Put a choice a team may change in the config file, not in a rule or a script.
2. Write the rule so it names the key and what the key means. Never write the value.
3. Give each key a default, a check on its shape and one script that reads it.
4. Before a decision or a rule says "change the key", make sure the key is in the shipped config.
5. When a key has no reader, cut it or find it a reader. Do not leave it as a placeholder.
6. When an option needs a list, make the script stop loudly when the option is on and the list is empty.
7. Leave the config file to a builder. An agent asked by someone else to change it says that a builder must.

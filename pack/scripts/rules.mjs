#!/usr/bin/env node
// Prints a rules file the way a step needs it, so the rules are in the agent's context when the step runs.
//   node scripts/rules.mjs print <topic> [--root <wiki>]
//
// It reads rules/<topic>.md. A table with the columns Option, Builds on, Rules out and Rule holds
// options: rules a team turns on by listing their IDs in `rules.on` in wiki.config.json. Only the
// options that are on are printed. Every other part of the file is printed as it stands.
// The commit guard runs rulesProblems, the same checks over every rules file, except "Pick one".
// It refuses, naming the fix, when:
//   - an option is on but one it builds on is off,
//   - two options that rule each other out are both on,
//   - a "Pick one:" line has none of its options on, so a step never runs on a taste nobody picked.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_ROOT, CONFIG_FILE, fail } from './lib.mjs';

export const RULES_DIR = 'rules';
const TOPIC_NAME = /^[a-z0-9][a-z0-9-]*$/;
const OPTION_HEADER = /^\|\s*Option\s*\|\s*Builds on\s*\|\s*Rules out\s*\|\s*Rule\s*\|\s*$/;
const TABLE_LINE = /^\|/;
const PICK_ONE = /^Pick one:\s*(.+)$/;
const ids = (cell) => [...cell.matchAll(/`([A-Z0-9_]+)`/g)].map((m) => m[1]);

export function readConfig(root) {
  const file = path.join(root, CONFIG_FILE);
  if (!fs.existsSync(file)) return {};
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (e) {
    fail(`${CONFIG_FILE} is not valid JSON: ${e.message}`);
  }
}

// The option IDs a wiki turned on.
export function optionsOn(config) {
  const on = config.rules?.on ?? [];
  if (!Array.isArray(on) || on.some((x) => typeof x !== 'string')) fail(`rules.on in ${CONFIG_FILE} must be a list of option IDs`);
  return new Set(on);
}

// Reads one option row: | `ID` | builds on | rules out | rule |
function parseOption(line) {
  const cells = line.split('|').slice(1, -1).map((c) => c.trim());
  const [id] = ids(cells[0] || '');
  if (!id || cells.length !== 4) return null;
  return { id, buildsOn: ids(cells[1]), rulesOut: ids(cells[2]), rule: cells[3] };
}

// Lists what is wrong with the options that are on. An empty list means the step can run.
// requirePick: a step needs a base picked. The commit guard does not, so a new wiki can commit before a builder picks.
export function optionProblems(options, groups, on, { requirePick = true } = {}) {
  const problems = [];
  const known = new Map(options.map((o) => [o.id, o]));
  const clashes = new Set();
  for (const o of options) {
    if (!on.has(o.id)) continue;
    for (const need of o.buildsOn) if (!on.has(need)) problems.push(`${o.id} builds on ${need}: turn ${need} on too, or turn ${o.id} off`);
    // One side listing the clash is enough. Each pair is named once.
    for (const clash of o.rulesOut) if (on.has(clash)) clashes.add([o.id, clash].sort().join(' and '));
  }
  for (const pair of clashes) problems.push(`${pair} rule each other out: turn one off`);
  for (const group of requirePick ? groups : []) {
    if (!group.some((id) => on.has(id))) problems.push(`nothing picked: a builder adds one of ${group.join(', ')} to rules.on in ${CONFIG_FILE}`);
  }
  for (const group of groups) for (const id of group) if (!known.has(id)) problems.push(`"Pick one" names ${id}, which has no row`);
  return problems;
}

// Splits a rules file into the text to print, its options and its "Pick one" groups.
// The text keeps only the rows of the options in `on`.
function parseRules(text, on) {
  const lines = text.split('\n');
  const out = [];
  const options = [];
  const groups = [];
  for (let i = 0; i < lines.length; i++) {
    const pick = lines[i].match(PICK_ONE);
    if (pick) {
      groups.push(ids(pick[1]));
      continue;
    }
    if (!OPTION_HEADER.test(lines[i])) {
      out.push(lines[i]);
      continue;
    }
    // An option table: skip its header and divider, then replace its rows with the options that are on.
    i += 2;
    const rows = [];
    for (; i < lines.length && TABLE_LINE.test(lines[i]); i++) {
      const o = parseOption(lines[i]);
      if (o) rows.push(o);
    }
    i--;
    options.push(...rows);
    // The text around a table reads as a menu for the builder. This line tells the agent that
    // every option printed is on: a Haiku run once skipped an option it took for a choice.
    const picked = rows.filter((o) => on.has(o.id));
    if (picked.length) out.push('This wiki turned on each option that follows. Follow every one.');
    for (const o of picked) out.push(`- ${o.rule} {#${o.id}}`);
  }
  return { text: out.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd() + '\n', options, groups };
}

// The rules text for a topic, with the options cut down to the ones that are on.
export function printRules({ root = DEFAULT_ROOT, topic }) {
  if (!TOPIC_NAME.test(topic || '')) fail(`topic "${topic}" must be lower case letters, digits and dashes`);
  const file = path.join(root, RULES_DIR, `${topic}.md`);
  if (!fs.existsSync(file)) fail(`no rules for "${topic}": ${RULES_DIR}/${topic}.md is missing`);
  const on = optionsOn(readConfig(root));
  const { text, options, groups } = parseRules(fs.readFileSync(file, 'utf8'), on);
  const problems = optionProblems(options, groups, on);
  if (problems.length) fail(`${RULES_DIR}/${topic}.md: ${problems.join('; ')}`);
  return text;
}

// For the commit guard: every bad combination of options across all rules files, and every ID in
// rules.on that no rules file offers. Nothing picked yet is not a problem here.
export function rulesProblems(root = DEFAULT_ROOT) {
  const on = optionsOn(readConfig(root));
  const dir = path.join(root, RULES_DIR);
  const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.md')).sort() : [];
  const problems = [];
  const offered = new Set();
  for (const f of files) {
    const { options, groups } = parseRules(fs.readFileSync(path.join(dir, f), 'utf8'), on);
    for (const o of options) offered.add(o.id);
    for (const p of optionProblems(options, groups, on, { requirePick: false })) problems.push(`${RULES_DIR}/${f}: ${p}`);
  }
  for (const id of on) if (!offered.has(id)) problems.push(`rules.on in ${CONFIG_FILE} names ${id}, which no file in ${RULES_DIR}/ offers`);
  return problems;
}

function main() {
  const args = process.argv.slice(2);
  const ri = args.indexOf('--root');
  const root = ri >= 0 ? path.resolve(args.splice(ri, 2)[1]) : DEFAULT_ROOT;
  const [cmd, topic] = args;
  try {
    if (cmd === 'print') process.stdout.write(printRules({ root, topic }));
    else {
      console.log('Usage: rules.mjs print <topic> [--root <wiki>]');
      process.exitCode = cmd ? 1 : 0;
    }
  } catch (e) {
    if (!e.userFacing) throw e;
    console.error(`rules: ${e.message}`);
    process.exitCode = 1;
  }
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) main();

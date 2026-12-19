#!/usr/bin/env node
// Blocks counts in plan files (root AGENTS.md: "No counts in status.md or any plan").
//   plan-check.mjs [<file>...]    No files: every workshop/plans/*.md and workshop/decisions.md. Exit 1 on a hit.
// A count is a number before a counted noun ("9 pages", "four pages", "28 of 43"), in digits or words.
// Not counts: "one" (a determiner), comparators ("more than 5 facts", ">5 facts"), code, link targets.
// A regex finds the obvious cases. A count written another way still needs the author.
import { readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_ROOT, readText } from './lib.mjs';

export const PLANS_DIR = 'workshop'; // status, plans and decisions
export const DECISIONS_FILE = 'workshop/decisions.md'; // sits in the root, but the count rule covers it
export const isPlanFile = (f) => f === DECISIONS_FILE || (f.startsWith(`${PLANS_DIR}/`) && f.endsWith('.md'));

const NOUNS = 'pages?|rows?|sources?|items?|steps?|gaps?|facts?|files?|issues?|PRs?|questions?|threads?|sessions?|lines?|corrections?|bullets?|agents?|tickets?|commits?|rules?|scripts?|checks?|decisions?';
const WORDS = 'two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|twenty|thirty|forty|fifty|hundred';
const NUM = `(?:\\d+|${WORDS})`;
// A number, up to two words between, then a counted noun.
const COUNT = new RegExp(`(?<![\\w#./-])${NUM}(?:\\s+[\\w-]+){0,2}?\\s+(?:${NOUNS})\\b|(?<![\\w#./-])${NUM}\\s+of\\s+${NUM}\\b`, 'gi');
// A threshold or a rule ("at least 5 facts", ">5 facts") is a design choice, not a count of what exists.
const COMPARATOR = /(?:[<>≥≤]\s*|\b(?:at least|at most|more than|fewer than|less than|up to)\s+)$/i;

function plain(text) {
  return text
    .replace(/`[^`]*`/g, ' ')
    .replace(/\[\[[^\]|]*\|([^\]]*)\]\]/g, '$1')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1');
}

export function countsIn(line) {
  const t = plain(line);
  const hits = [];
  for (const m of t.matchAll(COUNT)) {
    if (COMPARATOR.test(t.slice(0, m.index))) continue;
    hits.push(m[0]);
  }
  return hits;
}

export function planCheck(files, root = DEFAULT_ROOT) {
  const errors = [];
  for (const f of files) {
    readText(path.join(root, f)).split('\n').forEach((line, i) => {
      for (const h of countsIn(line)) errors.push({ code: 'PLAN-COUNT', file: f, line: i + 1, msg: `count "${h}": link to the list instead` });
    });
  }
  return errors;
}

export function main(argv) {
  const root = DEFAULT_ROOT;
  const files = argv.length ? argv : [...new Set(readdirSync(path.join(root, PLANS_DIR), { recursive: true }).filter((f) => f.endsWith('.md')).map((f) => `${PLANS_DIR}/${f}`).concat(DECISIONS_FILE))];
  const errors = planCheck(files, root);
  for (const e of errors) console.error(`ERROR ${e.code} ${e.file}:${e.line}  ${e.msg}`);
  return errors.length ? 1 : 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main(process.argv.slice(2));
}

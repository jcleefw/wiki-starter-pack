#!/usr/bin/env node
// Flags rows in workshop/decisions.md for the decision-trim skill: long rows, rows out of date order, rows in one topic that share most of their words, and paths a row names that no longer exist.
//   decisions-trim.mjs [<file>]    Prints "topic  line  reason  text". Always exits 0.
// A flag is a candidate, not an error. Whether two rows conflict, or a long row should stay, is the agent's and the user's call (skill decision-trim).
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { DEFAULT_ROOT, readText } from './lib.mjs';

export const DECISIONS_FILE = 'workshop/decisions.md';
export const LONG_ROW = 350; // working-styles/default/AGENTS.md, DECISION_PLAIN
const OVERLAP = 0.4;
const isRow = (line) => /^\| \d{4}-\d{2}-\d{2} \|/.test(line);
const words = (text) => new Set(text.toLowerCase().replace(/`[^`]*`/g, ' ').split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 4));
const jaccard = (a, b) => {
  const inter = [...a].filter((w) => b.has(w)).length;
  return inter / (a.size + b.size - inter || 1);
};
const PATH_LIKE = /`([\w./-]+\.(?:mjs|md|json|sh)|[\w.-]+\/[\w./-]+)`/g;

const git = (root, args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });

// A path a row names is fine when a tracked file has that path or that file name, or Git ignores it. Branches, zones and placeholders are skipped.
function knownPath(root, p) {
  if (/[<*~]|^origin\/|^[A-Z]/.test(p)) return true;
  if (fs.existsSync(path.join(root, p))) return true;
  let files = [];
  try { files = git(root, ['ls-files']).split('\n'); } catch { return true; }
  if (files.some((f) => f === p || f.endsWith(`/${p}`) || path.basename(f) === p)) return true;
  try { git(root, ['check-ignore', '-q', p]); return true; } catch { return false; }
}

// Flags for one decision file: { topic, line, reason, text }.
export function decisionsTrim(root = DEFAULT_ROOT, file = DECISIONS_FILE) {
  const flags = [];
  const rows = [];
  let topic = '(no topic)';
  let prev = null; // the date of the row before, in the same table
  readText(path.join(root, file)).split('\n').forEach((text, i) => {
    if (/^## /.test(text)) topic = text.replace(/^##\s+/, '').trim();
    if (!isRow(text)) { prev = null; return; }
    const date = text.slice(2, 12);
    if (prev && date > prev) flags.push({ topic, line: i + 1, reason: `out of order: dated later than the row before it (${prev}), so move it up`, text });
    prev = date;
    rows.push({ topic, line: i + 1, text, words: words(text) });
  });
  for (const r of rows) {
    if (r.text.length > LONG_ROW) flags.push({ topic: r.topic, line: r.line, reason: `long: ${r.text.length} characters`, text: r.text });
    for (const p of new Set([...r.text.matchAll(PATH_LIKE)].map((m) => m[1]))) {
      if (!/\//.test(p) && !/\.(mjs|md|json|sh)$/.test(p)) continue;
      if (!knownPath(root, p)) flags.push({ topic: r.topic, line: r.line, reason: `names ${p}, which is not in the repo`, text: r.text });
    }
  }
  for (let i = 0; i < rows.length; i++) {
    for (let j = i + 1; j < rows.length; j++) {
      if (rows[i].topic !== rows[j].topic) continue;
      const score = jaccard(rows[i].words, rows[j].words);
      if (score >= OVERLAP) flags.push({ topic: rows[j].topic, line: rows[j].line, reason: `shares ${Math.round(score * 100)}% of its words with line ${rows[i].line}`, text: rows[j].text });
    }
  }
  return flags.sort((a, b) => a.line - b.line);
}

export function main(argv, root = DEFAULT_ROOT) {
  for (const x of decisionsTrim(root, argv[0] || DECISIONS_FILE)) console.log(`${x.topic}\t${x.line}\t${x.reason}\t${x.text.slice(0, 110)}`);
  return 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main(process.argv.slice(2));
}

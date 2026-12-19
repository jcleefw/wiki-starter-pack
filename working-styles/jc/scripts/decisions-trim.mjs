#!/usr/bin/env node
// Flags decision rows for the decision-trim skill: long rows, rows in one topic that share most of their words, and paths a row names that no longer exist.
//   decisions-trim.mjs [<file>]    Prints "topic  line  reason  text" for workshop/decisions.md and wiki/content-decisions.md. Always exits 0.
// A flag is a candidate, not an error. Whether two rows conflict, or a long row should stay, is the agent's and the user's call (skill decision-trim).
// The guard counts decisions added since the last trim (decisions-check.mjs). A trim commit's subject starts "decisions trim:".
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_ROOT, git, readText } from './lib.mjs';
import { DECISIONS_FILE, DECISION_FILES, LONG_ROW, decisionCounts, TRIM_AT } from './decisions-check.mjs';

const OVERLAP = 0.4;
const isRow = (line) => /^\| \d{4}-\d{2}-\d{2} \|/.test(line);
const words = (text) => new Set(text.toLowerCase().replace(/`[^`]*`/g, ' ').split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 4));
const jaccard = (a, b) => {
  const inter = [...a].filter((w) => b.has(w)).length;
  return inter / (a.size + b.size - inter || 1);
};
const PATH_LIKE = /`([\w./-]+\.(?:mjs|md|json|sh)|[\w.-]+\/[\w./-]+)`/g;

// A path a row names is fine when a tracked file has that path or that file name, or Git ignores it. Branches, zones and placeholders are skipped.
function knownPath(root, p) {
  if (/[<*~]|^origin\/|^[A-Z]/.test(p) || /^N\/A$/.test(p)) return true;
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
  readText(path.join(root, file)).split('\n').forEach((text, i) => {
    if (/^## /.test(text)) topic = text.replace(/^##\s+/, '').trim();
    else if (isRow(text)) rows.push({ topic, line: i + 1, text, words: words(text) });
  });
  for (const r of rows) {
    if (r.text.length > LONG_ROW) flags.push({ topic: r.topic, line: r.line, reason: `long: ${r.text.length} characters`, text: r.text });
    for (const m of r.text.matchAll(PATH_LIKE)) {
      const p = m[1];
      if (!/\//.test(p) && !/\.(mjs|md|json|sh)$/.test(p)) continue;
      const known = knownPath(root, p);
      if (!known) flags.push({ topic: r.topic, line: r.line, reason: `names ${p}, which is not in the repo`, text: r.text });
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
  const files = argv[0] ? [argv[0]] : DECISION_FILES;
  for (const f of files) {
    const c = decisionCounts(root, f);
    if (c) console.log(`# ${f}: ${c.added} decisions added since ${c.since} (trim at ${TRIM_AT}), ${c.long} long rows`);
    let flags;
    try { flags = decisionsTrim(root, f); } catch { continue; }
    for (const x of flags) console.log(`${x.topic}\t${x.line}\t${x.reason}\t${x.text.slice(0, 110)}`);
  }
  return 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main(process.argv.slice(2));
}

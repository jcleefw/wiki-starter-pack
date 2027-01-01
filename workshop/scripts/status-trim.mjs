#!/usr/bin/env node
// Flags lines in workshop/status.md that look finished or point at scratch files, so the status-trim skill can judge them.
//   status-trim.mjs [<file>]    Prints "line  reason  text". Always exits 0: a flag is a candidate, not an error.
// A regex cannot tell "built, still watching" from "built, finished". The agent decides (skill status-trim).
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_ROOT, readText } from './lib.mjs';

export const STATUS_FILE = 'workshop/status.md';

const DONE = /\b(done|built|committed|applied|rewritten|merged|closed|fixed|exists?)\b/i;
const NOT_DONE = /\b(?:not|never|no)\s+(?:yet\s+)?(?:built|done|committed|applied|rewritten|merged|closed|fixed|exists?)\b|\bnot yet\b/gi;
const SCRATCH = /\/private\/tmp\/|\bscratchpad\b/i;
export function flagsIn(line) {
  const t = line.replace(/`[^`]*`/g, ' ');
  const out = [];
  if (SCRATCH.test(line)) out.push('scratch path');
  if (DONE.test(t.replace(NOT_DONE, ' '))) out.push('looks done');
  return out;
}

// A label the reader has not met: a bare issue or PR number, or an all-caps code name, with no meaning on the line.
// The user reads status.md cold, so a name needs its meaning next to it: a link, "(...)", ":" or "=" after it, or "means".
// A warning only. The agent adds the meaning or drops the label.
const ISSUE = /(?<![\w[`])#\d+\b/g;
const CODE_NAME = /\b[A-Z][A-Z0-9]*(?:[_-][A-Z0-9]+)+\b/g;
const EXPLAINED = (rest) => /^`?\s*(\(|:|=|—|–|\bmeans\b|\bis\b)/.test(rest);

export function labelsIn(line) {
  const out = [];
  if (/\]\([^)]*\)/.test(line.replace(/#\d+\)/g, ''))) {
    // links on the line: an issue number inside link text is explained by the link
    line = line.replace(/\[[^\]]*\]\([^)]*\)/g, ' ');
  }
  for (const m of line.matchAll(ISSUE)) out.push(`bare ${m[0]}: say what it is`);
  for (const m of line.matchAll(CODE_NAME)) {
    if (!EXPLAINED(line.slice(m.index + m[0].length))) out.push(`${m[0]} has no meaning on the line`);
  }
  return out;
}

export function statusLabels(root = DEFAULT_ROOT, file = STATUS_FILE) {
  const flags = [];
  readText(path.join(root, file)).split('\n').forEach((line, i) => {
    for (const reason of labelsIn(line)) flags.push({ file, line: i + 1, reason, text: line.trim() });
  });
  return flags;
}

// A Next row is one sentence of open work. A second sentence is usually history (what was settled) or detail that belongs in the plan or decisions.md.
// A warning only, and it does not depend on which word the writer picks. The agent moves the extra sentence or keeps it.
export function sentencesIn(row) {
  const cell = row.split('|')[1] || '';
  const t = cell.replace(/`[^`]*`/g, 'x').replace(/\[[^\]]*\]\([^)]*\)/g, 'x');
  return t.split(/[.!?](?=\s+[A-Z])/).map((x) => x.trim()).filter(Boolean).length;
}

export function statusRows(root = DEFAULT_ROOT, file = STATUS_FILE) {
  const flags = [];
  let inNext = false;
  readText(path.join(root, file)).split('\n').forEach((line, i) => {
    if (/^## /.test(line)) inNext = /^## Next\b/.test(line);
    if (!inNext || !/^\|/.test(line) || /^\|\s*(Step|-)/.test(line)) return;
    const n = sentencesIn(line);
    if (n > 1) flags.push({ file, line: i + 1, reason: `${n} sentences: keep the open work, move the rest to the plan or decisions.md`, text: line.trim() });
  });
  return flags;
}

export function statusTrim(root = DEFAULT_ROOT, file = STATUS_FILE) {
  const flags = [];
  readText(path.join(root, file)).split('\n').forEach((line, i) => {
    const reasons = flagsIn(line);
    if (reasons.length) flags.push({ file, line: i + 1, reason: reasons.join(', '), text: line.trim() });
  });
  return flags;
}

export function main(argv) {
  const flags = statusTrim(DEFAULT_ROOT, argv[0] || STATUS_FILE);
  for (const f of flags) console.log(`${f.line}\t${f.reason}\t${f.text.slice(0, 110)}`);
  for (const f of statusLabels(DEFAULT_ROOT, argv[0] || STATUS_FILE)) console.log(`${f.line}\t${f.reason}\t${f.text.slice(0, 110)}`);
  for (const f of statusRows(DEFAULT_ROOT, argv[0] || STATUS_FILE)) console.log(`${f.line}\t${f.reason}\t${f.text.slice(0, 110)}`);
  return 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main(process.argv.slice(2));
}

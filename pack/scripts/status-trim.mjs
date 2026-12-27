#!/usr/bin/env node
// Flags table rows in status.md that look finished or point at scratch files, so a builder or an agent can judge them.
//   status-trim.mjs [<file>]    Prints "line  reason  text". Always exits 0: a flag is a candidate, not an error.
// A regex cannot tell "built, still watching" from "built, finished". A person or an agent decides.
// Only table rows count: open work lives in the tables, and the guidance, the front matter and any prose around them are not rows.
// The guard prints the same flags as a WARN on every commit. It never blocks.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_ROOT } from './lib.mjs';

const readText = (file) => fs.readFileSync(file, 'utf8');

export const STATUS_FILE = 'status.md';
const isRow = (line) => line.trimStart().startsWith('|');

const DONE = /\b(done|built|committed|applied|rewritten|merged|closed|fixed)\b/i;
const NOT_DONE = /\b(?:not|never|no)\s+(?:yet\s+)?(?:built|done|committed|applied|rewritten|merged|closed|fixed)\b|\bnot yet\b/gi;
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
    if (!isRow(line)) return;
    for (const reason of labelsIn(line)) flags.push({ file, line: i + 1, reason, text: line.trim() });
  });
  return flags;
}

export function statusTrim(root = DEFAULT_ROOT, file = STATUS_FILE) {
  const flags = [];
  readText(path.join(root, file)).split('\n').forEach((line, i) => {
    if (!isRow(line)) return;
    const reasons = flagsIn(line);
    if (reasons.length) flags.push({ file, line: i + 1, reason: reasons.join(', '), text: line.trim() });
  });
  return flags;
}

export function main(argv) {
  const flags = statusTrim(DEFAULT_ROOT, argv[0] || STATUS_FILE);
  for (const f of flags) console.log(`${f.line}\t${f.reason}\t${f.text.slice(0, 110)}`);
  for (const f of statusLabels(DEFAULT_ROOT, argv[0] || STATUS_FILE)) console.log(`${f.line}\t${f.reason}\t${f.text.slice(0, 110)}`);
  return 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main(process.argv.slice(2));
}

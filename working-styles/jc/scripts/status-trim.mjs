#!/usr/bin/env node
// Flags lines in workshop/status.md that look finished or point at scratch files, so the status-trim skill can judge them.
//   status-trim.mjs [<file>]    Prints "line  reason  text". Always exits 0: a flag is a candidate, not an error.
// The guard prints the same flags as a WARN on every commit. It never blocks.
// A regex cannot tell "built, still watching" from "built, finished". The agent decides (skill status-trim).
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_ROOT, readText, loadConfig } from './lib.mjs';

export const STATUS_FILE = 'workshop/status.md';

const DONE = /\b(done|built|committed|applied|rewritten|ingested|merged|closed|fixed|walk-through done)\b/i;
const NOT_DONE = /\b(?:not|never|no)\s+(?:yet\s+)?(?:built|done|committed|applied|rewritten|ingested|merged|closed|fixed)\b|\bnot yet\b/gi;
// The vendor "last refreshed and ingested" lines in Where we are are state, not finished work.
const LAST_REFRESH = /^\s*-\s+[\w ]+:\s+last refreshed and ingested\b/i;
const SCRATCH = /\/private\/tmp\/|\bscratchpad\b/i;
// A vendor follow-up never lives in status.md: it goes on the vendor page or in gaps.md (wiki/content-decisions.md, 2026-12-09).
// A vendor name next to a waiting word is a candidate. The agent decides.
// Vendor names come from project/config.json (vendorWords). Without them the vendor-follow-up flag is off.
const vendorRe = (words) => (words.length ? new RegExp(`\\b(${words.join('|')})\\b`, 'i') : null);
const WAITING = /\b(repl(?:y|ies|ied)|answers?|confirm(?:s|ed|ation)?|waiting on|awaiting|closures?|follow-ups?)\b/i;

export function flagsIn(line, words = []) {
  const t = line.replace(/`[^`]*`/g, ' ');
  const out = [];
  if (LAST_REFRESH.test(line)) return out;
  if (SCRATCH.test(line)) out.push('scratch path');
  if (DONE.test(t.replace(NOT_DONE, ' '))) out.push('looks done');
  if (vendorRe(words)?.test(t) && WAITING.test(t)) out.push('vendor follow-up: move to the vendor page or gaps.md');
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

export function statusTrim(root = DEFAULT_ROOT, file = STATUS_FILE) {
  const flags = [];
  const words = loadConfig(root).vendorWords;
  readText(path.join(root, file)).split('\n').forEach((line, i) => {
    const reasons = flagsIn(line, words);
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

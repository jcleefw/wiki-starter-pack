#!/usr/bin/env node
// The violation log: one line per broken rule, written by scripts, never by the agent's own report.
//   node scripts/violations.mjs table                       count per rule ID, for the person at trim time
//   node scripts/violations.mjs add <RULE_ID> [--file <f>]  a hit found by session analysis
// check.mjs and the guard add their refusals, and the warnings in COUNTED_WARNINGS, on every run. Other warnings are notices.
// A default a wiki may turn off: how and where the table is shown is the wiki's own choice.
// The log is .agents/violations.local.jsonl, git-ignored: each line is { at, rule, file, by }.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_ROOT } from './lib.mjs';

export const LOG_FILE = '.agents/violations.local.jsonl';
const ID_FORM = /^[A-Z][A-Z0-9_]*$/;
// Warnings that mark a broken rule. They never block, but they count.
export const COUNTED_WARNINGS = ['HELD_GROWING', 'DECISIONS_ROWS'];

// Adds one line per refused finding, once per rule and file in a run. by: check, guard or session.
export function logViolations(root, findings, by, at = new Date().toISOString()) {
  const seen = new Set();
  const lines = [];
  for (const f of findings) {
    if ((f.warn && !COUNTED_WARNINGS.includes(f.code)) || !ID_FORM.test(f.code)) continue;
    const key = `${f.code} ${f.file}`;
    if (seen.has(key)) continue;
    seen.add(key);
    lines.push(JSON.stringify({ at, rule: f.code, file: f.file || '', by }));
  }
  if (!lines.length) return 0;
  const file = path.join(root, LOG_FILE);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.appendFileSync(file, lines.join('\n') + '\n');
  return lines.length;
}

export function readLog(root) {
  const file = path.join(root, LOG_FILE);
  if (!fs.existsSync(file)) return [];
  return fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } });
}

// Rows of the count table, most hits first: { rule, count, last, by }.
export function countTable(entries) {
  const rows = new Map();
  for (const e of entries) {
    const r = rows.get(e.rule) ?? { rule: e.rule, count: 0, last: '', by: new Set() };
    r.count++;
    if (e.at > r.last) r.last = e.at;
    r.by.add(e.by);
    rows.set(e.rule, r);
  }
  return [...rows.values()].map((r) => ({ ...r, last: r.last.slice(0, 10), by: [...r.by].sort().join(', ') }))
    .sort((a, b) => b.count - a.count || a.rule.localeCompare(b.rule));
}

export function formatTable(rows) {
  if (!rows.length) return 'No violations logged.';
  return ['| Rule | Count | Last | Found by |', '|---|---|---|---|', ...rows.map((r) => `| ${r.rule} | ${r.count} | ${r.last} | ${r.by} |`)].join('\n');
}

function main() {
  const argv = process.argv.slice(2);
  const ri = argv.indexOf('--root');
  const root = ri >= 0 ? path.resolve(argv.splice(ri, 2)[1]) : DEFAULT_ROOT;
  const [cmd, rule] = argv;
  if (cmd === 'table') { console.log(formatTable(countTable(readLog(root)))); return; }
  if (cmd === 'add' && rule && ID_FORM.test(rule)) {
    const fi = argv.indexOf('--file');
    logViolations(root, [{ code: rule, file: fi >= 0 ? argv[fi + 1] : '' }], 'session');
    console.log(`violations: logged ${rule}`);
    return;
  }
  console.error('usage: violations.mjs table | add <RULE_ID> [--file <f>] [--root <wiki>]');
  process.exitCode = 1;
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) main();

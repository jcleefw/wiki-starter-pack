#!/usr/bin/env node
// The workshop's violation log: one line per broken rule, written by the guard, never by the agent's own report.
//   node working-styles/default/scripts/violations.mjs table    count per rule ID in the local log
//   node working-styles/default/scripts/violations.mjs branch   the PR table: breaks in the staged changes, for the GitHub Action
// The guard logs on every run. An unfixed break counts once until it is fixed, matched by rule, file and line text.
// The log is .agents/violations.local.jsonl, git-ignored: each line is { at, rule, file, by }.
// The breaks still open are in .agents/violations-open.local.json, so a break seen again is not counted again.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_ROOT, git } from './lib.mjs';
import { DECISION_FILES, LONG_ROW, rowsOf } from './decisions-check.mjs';

export const LOG_FILE = '.agents/violations.local.jsonl';
export const OPEN_FILE = '.agents/violations-open.local.json';
// Every guard refusal counts. These are the refusal codes, for the PR table's footer.
export const REFUSALS = ['PRIVATE_WORD', 'BENCHMARK_WORD', 'PLAN_COUNT', 'DECISIONS_ORDER', 'DIARY_SAID', 'DIARY_DATES', 'RULE_ID_BAD', 'RULE_ID_DUP', 'MAIN_COMMIT'];
// Warnings that mark a broken rule. They never block, but they count. Other warnings are notices.
export const COUNTED_WARNINGS = ['STATUS_LABEL', 'DECISIONS_LONG', 'DECISIONS_DUP'];
// The Action cannot run these: the blocklist is local, and its hit would be public. A PR branch is never main.
export const LOCAL_ONLY = ['PRIVATE_WORD', 'MAIN_COMMIT'];
const MARK = '<!-- rule-breaks -->';

// A finding's file and the text that names the break. STATUS_LABEL carries "file:line" in its file field.
// The text is hashed, so a private word never reaches the log.
export function breakOf(root, f) {
  let file = f.file || '';
  let line = f.line || 0;
  const m = /^(.*):(\d+)$/.exec(file);
  if (m) { file = m[1]; line = Number(m[2]); }
  let text = f.msg || '';
  if (line) {
    try { text = fs.readFileSync(path.join(root, file), 'utf8').split('\n')[line - 1] ?? text; } catch { /* keep the message */ }
  }
  const hash = crypto.createHash('sha1').update(text.trim()).digest('hex').slice(0, 12);
  return { rule: f.code, file, key: `${f.code} ${file} ${hash}` };
}

// The counted breaks in a run's findings, one per key. Errors always count; a warning counts only if listed.
export function countedBreaks(root, errors, warnings) {
  const found = new Map();
  for (const f of [...errors, ...warnings.filter((w) => COUNTED_WARNINGS.includes(w.code))]) {
    const b = breakOf(root, f);
    if (!found.has(b.key)) found.set(b.key, b);
  }
  return [...found.values()];
}

function readOpen(root) {
  try { return JSON.parse(fs.readFileSync(path.join(root, OPEN_FILE), 'utf8')); } catch { return []; }
}

// Logs the breaks not already open. checked: the files this run looked at. An open break in a checked file that is
// no longer found is fixed, so it counts again if it comes back. Returns the number of lines logged.
export function logBreaks(root, breaks, checked, by = 'guard', at = new Date().toISOString()) {
  const open = readOpen(root);
  const openKeys = new Set(open.map((o) => o.key));
  const fresh = breaks.filter((b) => !openKeys.has(b.key));
  const looked = new Set(['', ...checked]);
  const nowKeys = new Set(breaks.map((b) => b.key));
  const stillOpen = open.filter((o) => !looked.has(o.file) && !nowKeys.has(o.key));
  fs.mkdirSync(path.join(root, '.agents'), { recursive: true });
  fs.writeFileSync(path.join(root, OPEN_FILE), JSON.stringify([...stillOpen, ...breaks.map(({ key, file }) => ({ key, file }))]) + '\n');
  if (!fresh.length) return 0;
  fs.appendFileSync(path.join(root, LOG_FILE), fresh.map((b) => JSON.stringify({ at, rule: b.rule, file: b.file, by })).join('\n') + '\n');
  return fresh.length;
}

export function readLog(root) {
  const file = path.join(root, LOG_FILE);
  if (!fs.existsSync(file)) return [];
  return fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } });
}

// Rows of the local count table, most hits first: { rule, count, last }.
export function countTable(entries) {
  const rows = new Map();
  for (const e of entries) {
    const r = rows.get(e.rule) ?? { rule: e.rule, count: 0, last: '' };
    r.count++;
    if (e.at > r.last) r.last = e.at;
    rows.set(e.rule, r);
  }
  return [...rows.values()].map((r) => ({ ...r, last: r.last.slice(0, 10) }))
    .sort((a, b) => b.count - a.count || a.rule.localeCompare(b.rule));
}

export function formatTable(rows) {
  if (!rows.length) return 'No violations logged.';
  return ['| Rule | Count | Last |', '|---|---|---|', ...rows.map((r) => `| ${r.rule} | ${r.count} | ${r.last} |`)].join('\n');
}

// The PR comment: breaks per rule with their files, rules with none left out. The first line marks the comment to edit.
export function prTable(breaks) {
  const rows = new Map();
  for (const b of breaks) {
    const r = rows.get(b.rule) ?? { rule: b.rule, count: 0, files: new Set() };
    r.count++;
    if (b.file) r.files.add(b.file);
    rows.set(b.rule, r);
  }
  const sorted = [...rows.values()].sort((a, b) => b.count - a.count || a.rule.localeCompare(b.rule));
  const checked = REFUSALS.length + COUNTED_WARNINGS.length - LOCAL_ONLY.length;
  const out = [MARK, '### Rule breaks in this branch', ''];
  if (!sorted.length) out.push('No rule breaks in this branch.');
  else out.push('| Rule | Breaks | Files |', '|---|---|---|', ...sorted.map((r) => `| ${r.rule} | ${r.count} | ${[...r.files].sort().join(', ')} |`));
  out.push('', `Checked ${checked} rules. Not checked here: ${LOCAL_ONLY.join(' and ')} (local only).`, 'Updated on each push.');
  return out.join('\n');
}

// The guard skips a decision file that HEAD does not hold, so a first commit does not warn. A branch can add the file,
// so here each of its rows is new: a row over the limit is a DECISIONS_LONG break.
export function newFileLongRows(root) {
  const show = (ref) => { try { return git(root, ['show', ref]); } catch { return null; } };
  return DECISION_FILES.filter((f) => show(`HEAD:${f}`) === null).flatMap((f) => {
    const after = show(`:${f}`);
    if (after === null) return [];
    return rowsOf(after).filter((row) => row.length > LONG_ROW).map((row) => ({ code: 'DECISIONS_LONG', file: f, msg: row }));
  });
}

async function main(argv) {
  const ri = argv.indexOf('--root');
  const root = ri >= 0 ? path.resolve(argv.splice(ri, 2)[1]) : DEFAULT_ROOT;
  if (argv[0] === 'table') { console.log(formatTable(countTable(readLog(root)))); return 0; }
  if (argv[0] === 'branch') {
    // The Action first runs `git reset --soft <base>`, so every change in the branch is staged.
    const { guard } = await import('./guard.mjs');
    const { errors, warnings } = guard({ root });
    warnings.push(...newFileLongRows(root));
    console.log(prTable(countedBreaks(root, errors.filter((e) => !LOCAL_ONLY.includes(e.code)), warnings)));
    return 0;
  }
  console.error('usage: violations.mjs table | branch [--root <workspace>]');
  return 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).then((code) => { process.exitCode = code; });
}

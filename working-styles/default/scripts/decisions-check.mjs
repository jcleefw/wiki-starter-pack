#!/usr/bin/env node
// Prints the length of each new or edited row in the decision file (DECISIONS-LEN), and warns DECISIONS-LONG over 300 characters.
// Refuses a staged decision file whose rows are not newest first within a table (DECISIONS_ORDER, orderErrors).
// Warns when a commit edits or removes a row that is already in workshop/decisions.md, or leaves a workshop/decisions.md row and a status.md line with shared wording.
//   decisions-check.mjs    Compare the staged workshop/decisions.md with the last commit. Always exits 0: it warns, it never blocks.
// The same decision in both files breaks "where a plan line goes". A script finds copied wording (a run of 8 words), not a paraphrase.
// A row is a table line that starts with a date. A new row is fine. A row that only moves is fine.
// A row whose text changed, or that is gone, is listed. A refactor can be a valid edit, so the agent
// checks that the edit was a decision the user made, and says so. A script cannot judge that.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_ROOT, git } from './lib.mjs';
import { loadConfig } from '../../../pack/scripts/lib.mjs';

export const DECISIONS_FILE = 'workshop/decisions.md';

const isRow = (line) => /^\| \d{4}-\d{2}-\d{2} \|/.test(line);
export const rowsOf = (text) => text.split('\n').filter(isRow);

// Rows in `before` that are not in `after`, word for word.
export function editedRows(before, after) {
  const kept = new Set(rowsOf(after));
  return rowsOf(before).filter((row) => !kept.has(row));
}

// A new or reworded row is measured against this many characters. A decision row is short: the decision, then the reason.
export const LONG_ROW = 300;
// Every decision file, by kind: how agents work, how pages are written, rules only this project would make.
export const DECISION_FILES = [DECISIONS_FILE];

// New or reworded rows of `after`, with their length.
export function rowLengths(before, after) {
  const had = new Set(rowsOf(before));
  return rowsOf(after).filter((row) => !had.has(row)).map((row) => ({ row, len: row.length }));
}

export function longRows(before, after, max = LONG_ROW) {
  return rowLengths(before, after).filter((r) => r.len > max).map((r) => r.row);
}

// --- Row order: each topic table runs newest first. This one refuses the commit. ---

// Rows dated later than the row above them in the same table: [{ line, row, above }]. A line that is not a row ends the table.
export function rowOrder(text) {
  const out = [];
  let prev = null;
  text.split('\n').forEach((line, i) => {
    if (!isRow(line)) { prev = null; return; }
    const date = line.slice(2, 12);
    if (prev && date > prev.date) out.push({ line: i + 1, row: line, above: prev.date });
    prev = { date };
  });
  return out;
}

// DECISIONS_ORDER errors for each staged decision file, read from the index.
export function orderErrors(files, root = DEFAULT_ROOT) {
  return DECISION_FILES.filter((f) => files.includes(f)).flatMap((f) => {
    const text = show(root, `:${f}`);
    if (text === null) return [];
    return rowOrder(text).map((o) => ({
      code: 'DECISIONS_ORDER',
      file: f,
      line: o.line,
      msg: `dated later than the row above it (${o.above}). Each topic runs newest first: move the row to the top of its table.`,
    }));
  });
}

export const STATUS_FILE = 'workshop/status.md';
const RUN = 8;

const wordsOf = (text) => text.toLowerCase().replace(/[`*_|[\]()]/g, ' ').split(/[^\p{L}\p{N}.\-/]+/u).filter(Boolean);

// Added lines of `after` (not in `before`) that share a run of RUN words with one of the `rows`. Returns the shared run.
export function copiedRuns(rows, before, after) {
  const had = new Set(before.split('\n'));
  const grams = new Map();
  for (const row of rows) {
    const w = wordsOf(row);
    for (let i = 0; i + RUN <= w.length; i++) grams.set(w.slice(i, i + RUN).join(' '), row);
  }
  const hits = [];
  for (const line of after.split('\n')) {
    if (had.has(line)) continue;
    const w = wordsOf(line);
    for (let i = 0; i + RUN <= w.length; i++) {
      const g = w.slice(i, i + RUN).join(' ');
      if (grams.has(g)) {
        hits.push({ run: g, line: line.trim() });
        break;
      }
    }
  }
  return hits;
}

function show(root, ref) {
  try {
    return git(root, ['show', ref]);
  } catch {
    return null; // no such file in that commit or in the index
  }
}

function longWarnings(files, root) {
  return DECISION_FILES.filter((f) => files.includes(f)).flatMap((f) => {
    const before = show(root, `HEAD:${f}`);
    const after = show(root, `:${f}`);
    if (before === null || after === null) return [];
    return rowLengths(before, after).map(({ row, len }) => ({
      code: len > LONG_ROW ? 'DECISIONS-LONG' : 'DECISIONS-LEN',
      file: f,
      msg: `${len} / ${LONG_ROW} characters (${len > LONG_ROW ? `+${len - LONG_ROW}: cut it to the decision and the reason` : 'ok'}): "${row.slice(0, 70)}…"`,
    }));
  });
}

// --- Decision counter: rows added since the last trim, per decision file ---
// The last trim is the latest commit whose subject starts "decisions trim:". With none yet, the count starts at the commit
// that added this counter. Nothing is stored in a file, so a count cannot go stale. Warns only.
// The threshold is decisions.trimAfter in pack/wiki.config.json, so the workshop's own file tests the pack default.
export const trimAt = (root = DEFAULT_ROOT) => loadConfig(path.join(root, 'pack')).decisions.trimAfter;
export const TRIM_SUBJECT = 'decisions trim:';
const COUNTER_MARK = 'DECISIONS-COUNT';

function trimBase(root) {
  const find = (args) => { try { return git(root, args).trim().split('\n')[0] || null; } catch { return null; } };
  return find(['log', '-1', '--format=%H', `--grep=^${TRIM_SUBJECT}`])
    ?? find(['log', '--reverse', '--format=%H', `-S${COUNTER_MARK}`, '--', 'working-styles/default/scripts/decisions-check.mjs']);
}

// { added, long, since } for one file against the base commit, or null when there is no base yet.
export function decisionCounts(root, file, base = trimBase(root)) {
  if (!base) return null;
  const before = show(root, `${base}:${file}`) ?? '';
  const after = show(root, `:${file}`);
  if (after === null) return null;
  const had = new Set(rowsOf(before));
  let since = '';
  try { since = git(root, ['log', '-1', '--format=%ad', '--date=short', base]).trim(); } catch { /* keep empty */ }
  return { added: rowsOf(after).filter((r) => !had.has(r)).length, long: rowsOf(after).filter((r) => r.length > LONG_ROW).length, since };
}

export function counterWarnings(files, root = DEFAULT_ROOT, threshold = trimAt(root)) {
  const base = trimBase(root);
  const out = [];
  for (const f of DECISION_FILES) {
    const c = decisionCounts(root, f, base);
    if (!c) continue;
    const over = c.added >= threshold;
    if (!over && !files.includes(f)) continue;
    out.push({
      code: over ? 'DECISIONS-TRIM' : 'DECISIONS-COUNT',
      file: f,
      msg: `${c.added} decisions added since ${c.since}, ${c.long} long rows${over ? `: run decision trim (threshold ${threshold})` : ''}`,
    });
  }
  return out;
}

// --- A branch that adds a check script or a hook without any decision row ---

export function missingRowWarnings(root = DEFAULT_ROOT) {
  let base;
  try { base = git(root, ['merge-base', 'HEAD', 'main']).trim(); } catch { return []; }
  if (!base) return [];
  let status;
  try { status = git(root, ['diff', '--cached', '--name-status', base]).split('\n').filter(Boolean).map((l) => l.split('\t')); } catch { return []; }
  const changed = status.map(([, f]) => f);
  if (DECISION_FILES.some((f) => changed.includes(f))) return [];
  const added = status.filter(([s, f]) => s === 'A' && /^working-styles\/[^/]+\/(?:scripts|hooks)\/[^/]+\.mjs$/.test(f)).map(([, f]) => f);
  const what = added;
  if (!what.length) return [];
  return [{ code: 'DECISIONS-MISSING', file: DECISIONS_FILE, msg: `this branch adds ${what.join(', ')} and changes no decision row. Does it carry a decision? Add the row, or say none is needed.` }];
}

export function decisionsCheck(files, root = DEFAULT_ROOT) {
  return [...counterWarnings(files, root), ...missingRowWarnings(root), ...rowChecks(files, root)];
}

function rowChecks(files, root) {
  const long = longWarnings(files, root);
  const touchesDecisions = files.includes(DECISIONS_FILE);
  const touchesStatus = files.includes(STATUS_FILE);
  if (!touchesDecisions && !touchesStatus) return long;
  const before = show(root, `HEAD:${DECISIONS_FILE}`);
  const after = show(root, `:${DECISIONS_FILE}`);
  if (before === null || after === null) return long;
  const edited = touchesDecisions
    ? editedRows(before, after).map((row) => ({
        code: 'DECISIONS-EDIT',
        file: DECISIONS_FILE,
        msg: `an existing row was edited or removed: "${row.slice(0, 90)}…". Check that editing it was a decision the user made, and say so.`,
      }))
    : [];
  // A new row is checked against all of status.md. A new status line is checked against all the rows.
  // So the copy is found even when the two files are committed at different times.
  const dup = [];
  const sBefore = show(root, `HEAD:${STATUS_FILE}`);
  const sAfter = show(root, `:${STATUS_FILE}`);
  if (sBefore !== null && sAfter !== null) {
    const had = new Set(rowsOf(before));
    const newRows = rowsOf(after).filter((r) => !had.has(r));
    const hits = [...copiedRuns(newRows, '', sAfter), ...copiedRuns(rowsOf(after), sBefore, sAfter)];
    const seen = new Set();
    for (const h of hits) {
      if (seen.has(h.line)) continue;
      seen.add(h.line);
      dup.push({
        code: 'DECISIONS-DUP',
        file: STATUS_FILE,
        msg: `"${h.line.slice(0, 90)}…" repeats wording from workshop/decisions.md ("${h.run}…"). A decision goes in workshop/decisions.md only. status.md keeps the open work and a link.`,
      });
    }
  }
  return [...edited, ...dup, ...long];
}

export function main() {
  const root = DEFAULT_ROOT;
  const warnings = decisionsCheck([...DECISION_FILES, STATUS_FILE], root);
  for (const w of warnings) console.error(`WARN ${w.code} ${w.file}  ${w.msg}`);
  return 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main();
}

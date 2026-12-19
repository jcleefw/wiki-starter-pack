// Tests for decisions-check: a warning when an existing workshop/decisions.md row is edited or removed.
//   node --test working-styles/default/scripts/test/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { editedRows, rowsOf, vendorRows, vendorNames, copiedRuns, decisionsCheck, longRows, rowLengths, LONG_ROW, DECISIONS_FILE } from '../decisions-check.mjs';

const A = '| 2026-11-26 | **Reviewer blocks only on facts.** |';
const B = '| 2026-11-27 | **Reviewer blocks diary pages.** |';
const HEAD = `# Decisions\n\n| Date | Decision |\n|---|---|\n${A}\n${B}\n`;

test('decisions-check: only dated table lines are rows', () => {
  assert.deepEqual(rowsOf(HEAD), [A, B]);
});

test('decisions-check: an unchanged file does not warn', () => {
  assert.deepEqual(editedRows(HEAD, HEAD), []);
});

test('decisions-check: a new row does not warn', () => {
  assert.deepEqual(editedRows(HEAD, `${HEAD}| 2026-11-28 | **New.** |\n`), []);
});

test('decisions-check: rows that only move do not warn', () => {
  const moved = `# Decisions\n\n## Topic\n\n| Date | Decision |\n|---|---|\n${B}\n${A}\n`;
  assert.deepEqual(editedRows(HEAD, moved), []);
});

test('decisions-check: a reworded row warns', () => {
  const edited = HEAD.replace('only on facts', 'on everything');
  assert.deepEqual(editedRows(HEAD, edited), [A]);
});

test('decisions-check: a removed row warns', () => {
  assert.deepEqual(editedRows(HEAD, HEAD.replace(`${B}\n`, '')), [B]);
});

function sh(dir, args) {
  const r = spawnSync('git', args, { cwd: dir, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
}

function repo() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'decisions-'));
  sh(dir, ['init', '-q']);
  sh(dir, ['config', 'user.email', 't@example.com']);
  sh(dir, ['config', 'user.name', 't']);
  const file = path.join(dir, DECISIONS_FILE);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, HEAD);
  sh(dir, ['add', '.']);
  sh(dir, ['commit', '-q', '-m', 'first']);
  return { dir, file };
}

test('decisions-check: reads the staged file against the last commit', () => {
  const { dir, file } = repo();
  fs.writeFileSync(file, HEAD.replace('only on facts', 'on everything'));
  sh(dir, ['add', file]);
  const w = decisionsCheck([DECISIONS_FILE], dir).filter((x) => x.code !== 'DECISIONS-LEN');
  assert.equal(w.length, 1);
  assert.equal(w[0].code, 'DECISIONS-EDIT');
  assert.match(w[0].msg, /decision the user made/);
});

test('decisions-check: a file that is not staged is not checked', () => {
  const { dir } = repo();
  assert.deepEqual(decisionsCheck(['AGENTS.md'], dir), []);
});

test('decisions-check: a first commit of the file does not warn', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'decisions-new-'));
  sh(dir, ['init', '-q']);
  const file = path.join(dir, DECISIONS_FILE);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, HEAD);
  sh(dir, ['add', '.']);
  assert.deepEqual(decisionsCheck([DECISIONS_FILE], dir), []);
});

test('decisions-check: a new row that names a vendor warns', () => {
  const row = '| 2026-11-29 | **Acme auth is covered by onboarding.** |';
  assert.deepEqual(vendorRows(HEAD, `${HEAD}${row}\n`, ['acme', 'umbrella']), [row]);
});

test('decisions-check: a new row with no vendor does not warn', () => {
  assert.deepEqual(vendorRows(HEAD, `${HEAD}| 2026-11-29 | **No counts in plans.** |\n`, ['acme']), []);
});

test('decisions-check: an existing row that names a vendor does not warn', () => {
  const old = `${HEAD}| 2026-11-23 | **Other vendors are a mention only (initech).** |\n`;
  assert.deepEqual(vendorRows(old, old, ['initech']), []);
});

test('decisions-check: vendor names come from folders, so a new vendor is covered', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'vendors-'));
  fs.mkdirSync(path.join(root, 'integrations/newvendor'), { recursive: true });
  fs.mkdirSync(path.join(root, 'wiki/pages/vendors/other-vendor'), { recursive: true });
  assert.deepEqual(vendorNames(root).sort(), ['newvendor', 'other-vendor']);
  const row = '| 2026-11-29 | **NewVendor needs a guide.** |';
  assert.deepEqual(vendorRows(HEAD, `${HEAD}${row}\n`, vendorNames(root)), [row]);
});

test('decisions-check: a workspace with no vendor folders warns for nothing', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'novendors-'));
  assert.deepEqual(vendorNames(root), []);
  assert.deepEqual(vendorRows(HEAD, `${HEAD}| 2026-11-29 | **Anything.** |\n`, []), []);
});

test('decisions-check: copied wording in a new status line warns', () => {
  const row = '| 2026-12-01 | **One template per page topic.** A fact that fits no section goes to a needs placing list in the meta folder. |';
  const before = '# Status\n';
  const copied = `${before}- A fact that fits no section goes to a needs placing list in the meta folder, with the date.\n`;
  const own = `${before}- Next: run the writer on the new templates and compare with the hand-written pages.\n`;
  assert.equal(copiedRuns([row], before, copied).length, 1);
  assert.deepEqual(copiedRuns([row], before, own), []);
});

test('decisions-check: a status line that was already there does not warn', () => {
  const row = '| 2026-12-01 | **Rule.** A fact that fits no section goes to a needs placing list in the meta folder. |';
  const status = '- A fact that fits no section goes to a needs placing list in the meta folder.\n';
  assert.deepEqual(copiedRuns([row], status, status), []);
});

test('decisions-check: a new or reworded row over the limit warns, an old long row does not', () => {
  const long = `| 2026-12-06 | **Long.** ${'word '.repeat(LONG_ROW / 5)}|`;
  assert.deepEqual(longRows(HEAD, `${HEAD}${long}\n`), [long]);
  assert.deepEqual(longRows(`${HEAD}${long}\n`, `${HEAD}${long}\n`), []);
  assert.deepEqual(longRows(HEAD, `${HEAD}| 2026-12-06 | **Short.** |\n`), []);
  assert.equal(longRows(`${HEAD}${long}\n`, `${HEAD}${long.replace('Long', 'Longer')}\n`).length, 1);
});

test('decisions-check: each new or reworded row reports its length', () => {
  const lens = rowLengths(HEAD, `${HEAD}| 2026-12-06 | **Short.** |\n`);
  assert.equal(lens.length, 1);
  assert.equal(lens[0].len, '| 2026-12-06 | **Short.** |'.length);
  assert.deepEqual(rowLengths(HEAD, HEAD), []);
});

import { counterWarnings, decisionCounts, missingRowWarnings, TRIM_SUBJECT } from '../decisions-check.mjs';

const rowN = (n) => `| 2026-12-1${n % 10} | **Rule ${n}.** |`;

test('decision counter: counts rows added since the last trim commit, and long rows, per file', () => {
  const { dir, file } = repo();
  fs.appendFileSync(file, `${rowN(1)}\n`);
  sh(dir, ['commit', '-q', '-am', `${TRIM_SUBJECT} merged two rows`]);
  fs.appendFileSync(file, `${rowN(2)}\n${rowN(3)}\n| 2026-12-14 | **Long.** ${'x'.repeat(320)} |\n`);
  sh(dir, ['add', file]);
  const c = decisionCounts(dir, DECISIONS_FILE);
  assert.equal(c.added, 3);
  assert.equal(c.long, 1);
  const w = counterWarnings([DECISIONS_FILE], dir);
  assert.equal(w.length, 1);
  assert.equal(w[0].code, 'DECISIONS-COUNT');
  assert.match(w[0].msg, /^3 decisions added since \d{4}-\d{2}-\d{2}, 1 long rows$/);
});

test('decision counter: warns "run decision trim" at the threshold, even when the file is not staged', () => {
  const { dir, file } = repo();
  fs.appendFileSync(file, `${rowN(1)}\n`);
  sh(dir, ['commit', '-q', '-am', `${TRIM_SUBJECT} start`]);
  fs.appendFileSync(file, `${rowN(2)}\n${rowN(3)}\n`);
  sh(dir, ['commit', '-q', '-am', 'two rows']);
  assert.deepEqual(counterWarnings(['AGENTS.md'], dir), [], 'below the threshold and not staged: quiet');
  const w = counterWarnings(['AGENTS.md'], dir, 2);
  assert.equal(w[0].code, 'DECISIONS-TRIM');
  assert.match(w[0].msg, /run decision trim/);
});

test('decision counter: no trim commit and no counter commit yet means no count', () => {
  const { dir } = repo();
  assert.deepEqual(counterWarnings([DECISIONS_FILE], dir), []);
});

function branchRepo() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'decisions-branch-'));
  sh(dir, ['init', '-q', '-b', 'main']);
  sh(dir, ['config', 'user.email', 't@example.com']);
  sh(dir, ['config', 'user.name', 't']);
  fs.mkdirSync(path.join(dir, 'working-styles/default/scripts'), { recursive: true }); fs.mkdirSync(path.join(dir, 'workshop'), { recursive: true });
  fs.writeFileSync(path.join(dir, DECISIONS_FILE), HEAD);
  fs.writeFileSync(path.join(dir, 'working-styles/default/scripts/lint.mjs'), "err('OLD_CODE', 'x');\n");
  sh(dir, ['add', '.']);
  sh(dir, ['commit', '-q', '-m', 'first']);
  sh(dir, ['switch', '-q', '-c', 'work']);
  return dir;
}

test('missing row: a branch that adds a check script and no decision row warns', () => {
  const dir = branchRepo();
  fs.writeFileSync(path.join(dir, 'working-styles/default/scripts/new-check.mjs'), '// check\n');
  sh(dir, ['add', '.']);
  const w = missingRowWarnings(dir);
  assert.equal(w.length, 1);
  assert.match(w[0].msg, /working-styles\/default\/scripts\/new-check\.mjs/);
});

test('missing row: a new lint code warns, an old one does not, and a decision row silences it', () => {
  const dir = branchRepo();
  fs.writeFileSync(path.join(dir, 'working-styles/default/scripts/lint.mjs'), "err('OLD_CODE', 'x');\n");
  sh(dir, ['add', '.']);
  assert.deepEqual(missingRowWarnings(dir), []);
  fs.appendFileSync(path.join(dir, 'working-styles/default/scripts/lint.mjs'), "warn('NEW_CODE', 'y');\n");
  sh(dir, ['add', '.']);
  assert.match(missingRowWarnings(dir)[0].msg, /lint code NEW_CODE/);
  fs.appendFileSync(path.join(dir, DECISIONS_FILE), `${rowN(5)}\n`);
  sh(dir, ['add', '.']);
  assert.deepEqual(missingRowWarnings(dir), []);
});

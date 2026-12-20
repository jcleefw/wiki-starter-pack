// Tests for the violation log: what is logged, and the count table.
//   node --test scripts/test/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { logViolations, readLog, countTable, formatTable } from '../violations.mjs';

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'violations-'));

test('violations: refusals and counted warnings are logged once per rule and file in a run, notices are not', () => {
  const root = tmp();
  const n = logViolations(root, [
    { code: 'FOOTNOTE_MISSING', file: 'a.md' },
    { code: 'FOOTNOTE_MISSING', file: 'a.md' },
    { code: 'HELD_GROWING', file: 'held/HELD.md', warn: true },
    { code: 'DECISIONS_TRIM', file: 'decisions.md', warn: true },
  ], 'check', '2026-12-20T01:00:00Z');
  assert.equal(n, 2);
  assert.deepEqual(readLog(root).map((e) => [e.rule, e.by]), [['FOOTNOTE_MISSING', 'check'], ['HELD_GROWING', 'check']]);
});

test('violations: the table counts per rule, most hits first, with the last date and who found it', () => {
  const rows = countTable([
    { at: '2026-12-01T00:00:00Z', rule: 'ONE_QUESTION', by: 'session' },
    { at: '2026-12-03T00:00:00Z', rule: 'ONE_QUESTION', by: 'session' },
    { at: '2026-12-02T00:00:00Z', rule: 'MAP_STALE', by: 'check' },
  ]);
  assert.deepEqual(rows.map((r) => [r.rule, r.count, r.last, r.by]), [['ONE_QUESTION', 2, '2026-12-03', 'session'], ['MAP_STALE', 1, '2026-12-02', 'check']]);
  assert.match(formatTable(rows), /\| ONE_QUESTION \| 2 \|/);
  assert.equal(formatTable([]), 'No violations logged.');
});

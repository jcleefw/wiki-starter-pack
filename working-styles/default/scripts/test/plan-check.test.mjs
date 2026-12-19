// Tests for the plan-file count check: what it blocks and what it leaves alone.
//   node --test working-styles/default/scripts/test/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { countsIn } from '../plan-check.mjs';

test('plan: digits and number words before a counted noun are counts', () => {
  assert.equal(countsIn('- Ingested 9 pages.').length, 1);
  assert.equal(countsIn('- Rewrote four pages.').length, 1);
  assert.equal(countsIn('- Six lines went in.').length, 1);
});

test('plan: a count with words between is still a count', () => {
  assert.equal(countsIn('- Four more judgement lines.').length, 1);
  assert.equal(countsIn('- Removed 2 real gaps.').length, 1);
});

test('plan: "N of M" is a count', () => {
  assert.equal(countsIn('- 28 of 43 were judgement.').length, 1);
});

test('plan: "one" and thresholds are not counts', () => {
  assert.deepEqual(countsIn('- One file, one line per step.'), []);
  assert.deepEqual(countsIn('- A subpage when >5 facts.'), []);
  assert.deepEqual(countsIn('- At least 5 facts.'), []);
});

test('plan: dates, ticket numbers, code and links are not counts', () => {
  assert.deepEqual(countsIn('| 2026-11-26 | Rule | #26 rule |'), []);
  assert.deepEqual(countsIn('- See `9 pages` and [the list](3-files.md).'), []);
  assert.deepEqual(countsIn('- PRs #15–#26 and issues #6–#14 closed.'), []);
});

test('plan: a count in workshop/decisions.md is blocked too', async () => {
  const { planCheck } = await import('../plan-check.mjs');
  const fs = await import('node:fs');
  const os = await import('node:os');
  const path = await import('node:path');
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'plan-check-'));
  fs.mkdirSync(path.join(root, 'workshop/plans'), { recursive: true });
  fs.writeFileSync(path.join(root, 'workshop/decisions.md'), '| 2026-11-28 | Six lines. |\n');
  const errors = planCheck(['workshop/decisions.md'], root);
  assert.equal(errors.length, 1);
  assert.equal(errors[0].line, 1);
});

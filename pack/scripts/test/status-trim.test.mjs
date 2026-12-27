// Tests for the status.md trim flags: what looks finished and what does not.
//   node --test scripts/test/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { flagsIn } from '../status-trim.mjs';

test('status-trim: finished words are flagged', () => {
  assert.deepEqual(flagsIn('- Walk-through done. Applied, not committed.'), ['looks done']);
  assert.deepEqual(flagsIn('- Lint heading check built 2026-12-02.'), ['looks done']);
});

test('status-trim: open work is not flagged', () => {
  assert.deepEqual(flagsIn('- Not built: the needs-placing list.'), []);
  assert.deepEqual(flagsIn('- Not yet proven in a live session.'), []);
  assert.deepEqual(flagsIn('| Send the ask | Builder |'), []);
});

test('status-trim: scratch paths are flagged', () => {
  assert.deepEqual(flagsIn('- Drafts in /private/tmp/claude-502/x/scratchpad/a.md'), ['scratch path']);
});

test('status-trim: words inside code are ignored', () => {
  assert.deepEqual(flagsIn('- Run `node done.mjs` next.'), []);
});

import { labelsIn } from '../status-trim.mjs';

test('status labels: a bare issue number or code name is flagged', () => {
  assert.equal(labelsIn('- Level 2 waits for #53.').length, 1);
  assert.equal(labelsIn('- Rule: the `CODE_STATE` row.').length, 1);
  assert.equal(labelsIn('- The `RULE_REMOVED` warning fires.').length, 1);
});

test('status labels: a label with its meaning, or a link, is not flagged', () => {
  assert.deepEqual(labelsIn('- `CODE_STATE` (a PR number on a page) fires.'), []);
  assert.deepEqual(labelsIn('- `CODE_STATE`: a PR number on a page.'), []);
  assert.deepEqual(labelsIn('- See [#53 Level 3 test](https://example.com/53).'), []);
  assert.deepEqual(labelsIn('- Run the `status-trim` skill and `plan-check.mjs`.'), []);
});


import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { statusTrim, statusLabels } from '../status-trim.mjs';

test('status-trim: the status.md template raises no flag, so a new wiki starts quiet', () => {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
  assert.ok(fs.existsSync(path.join(root, 'status.md')));
  assert.deepEqual(statusTrim(root), []);
  assert.deepEqual(statusLabels(root), []);
});

test('status-trim: only table rows are checked, prose and front matter are not', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'strim-'));
  fs.writeFileSync(path.join(root, 'status.md'), '---\nupdated: YYYY-MM-DD\n---\n\nRemove a row when the step is done.\n\n| Step | Owner |\n|---|---|\n| The parser is built and merged. | Builder |\n');
  assert.deepEqual(statusTrim(root).map((f) => f.line), [9]);
  assert.deepEqual(statusLabels(root), []);
});

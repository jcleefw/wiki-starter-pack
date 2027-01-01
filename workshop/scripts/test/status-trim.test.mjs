// Tests for the status.md trim flags: what looks finished and what does not.
//   node --test workshop/scripts/test/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { flagsIn } from '../status-trim.mjs';

test('status-trim: finished words are flagged', () => {
  assert.deepEqual(flagsIn('- Walk-through done. Applied, not committed.'), ['looks done']);
  assert.deepEqual(flagsIn('- Lint heading check built 2026-12-02.'), ['looks done']);
});

test('status-trim: open work is not flagged', () => {
  assert.deepEqual(flagsIn('- Not built: the needs-placing list.'), []);
  assert.deepEqual(flagsIn('- The check runner exists.'), ['looks done']);
  assert.deepEqual(flagsIn('- The file does not exist yet.'), []);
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


import { sentencesIn, statusRows } from '../status-trim.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

test('status rows: a Next row counts its sentences, not its words', () => {
  assert.equal(sentencesIn('| Build the page checks. | Builder |'), 1);
  assert.equal(sentencesIn('| Build the page checks. The style is settled. | Builder |'), 2);
  assert.equal(sentencesIn('| Run `a.b. C` and see [x. Y](u). | Builder |'), 1);
});

test('status rows: only the Next table is checked', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'st-'));
  fs.mkdirSync(path.join(dir, 'workshop'));
  fs.writeFileSync(path.join(dir, 'workshop/status.md'), '## To discuss\n\n| Item | Owner |\n|---|---|\n| One. Two. | B |\n\n## Next\n\n| Step | Owner |\n|---|---|\n| One. | B |\n| One. Two. | B |\n');
  const flags = statusRows(dir);
  assert.equal(flags.length, 1);
  assert.equal(flags[0].line, 12);
});

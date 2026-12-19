// Tests for the status.md trim flags: what looks finished and what does not.
//   node --test working-styles/default/scripts/test/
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
  assert.deepEqual(flagsIn('| Send the Acme ask | JC |', ['Acme']), []);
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
  assert.equal(labelsIn('- The `RULE-REMOVED` warning fires.').length, 1);
});

test('status labels: a label with its meaning, or a link, is not flagged', () => {
  assert.deepEqual(labelsIn('- `CODE_STATE` (a PR number on a page) fires.'), []);
  assert.deepEqual(labelsIn('- `CODE_STATE`: a PR number on a page.'), []);
  assert.deepEqual(labelsIn('- See [#53 Level 3 test](https://example.com/53).'), []);
  assert.deepEqual(labelsIn('- Run the `status-trim` skill and `plan-check.mjs`.'), []);
});

test('status-trim: a vendor follow-up is flagged, other vendor lines are not', () => {
  assert.deepEqual(flagsIn('- Hold the minSoc closure until SAJ replies.', ['SAJ']), ['vendor follow-up: move to the vendor page or gaps.md']);
  assert.deepEqual(flagsIn('- Waiting on Globex to confirm the limit.', ['Globex']), ['vendor follow-up: move to the vendor page or gaps.md']);
  assert.deepEqual(flagsIn('- Karen confirms the draft.'), []);
  assert.deepEqual(flagsIn('- SAJ: last refreshed and ingested 2026-12-15.'), []);
  assert.deepEqual(flagsIn('| Send the Acme ask | JC |', ['Acme']), []);
});

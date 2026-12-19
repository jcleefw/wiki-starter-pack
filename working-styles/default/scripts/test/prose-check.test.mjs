// Tests for the bullets-to-prose warning: what it flags and what it leaves alone.
//   node --test working-styles/default/scripts/test/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { proseTurns, sentences } from '../prose-check.mjs';

const BULLETS = '## Limits\n\n- Cap is 0 W.\n- Limit clears after 5 min.\n- Reserve is fixed.\n';
const PROSE = '## Limits\n\nThe cap is 0 W. The limit clears after 5 minutes. The reserve is fixed.\n';

test('prose: bullets rewritten as a paragraph of 3 sentences are flagged', () => {
  const hits = proseTurns(BULLETS, PROSE);
  assert.equal(hits.length, 1);
  assert.equal(hits[0].section, 'Limits');
  assert.equal(hits[0].sentences, 3);
});

test('prose: a short paragraph of 2 sentences is fine', () => {
  assert.deepEqual(proseTurns(BULLETS, '## Limits\n\nThe cap is 0 W. The limit clears after 5 minutes.\n'), []);
});

test('prose: a section that was already a paragraph is fine', () => {
  assert.deepEqual(proseTurns(PROSE, PROSE), []);
});

test('prose: bullets kept next to a lead-in paragraph are fine', () => {
  assert.deepEqual(proseTurns(BULLETS, `${BULLETS}\nOne. Two. Three.\n`), []);
});

test('prose: a table or a footnote definition is not a paragraph', () => {
  assert.deepEqual(proseTurns(BULLETS, '## Limits\n\n| A. B. C. | x |\n\n[^1]: path/a.md. Two. Three.\n'), []);
});

test('prose: sentences ignore code, links and footnote marks', () => {
  assert.equal(sentences('Set `a.b. c.` in [x](https://a.b/c.d. e)[^1]. Done.'), 2);
});

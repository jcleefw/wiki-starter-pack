// Tests for the diary check: what it flags and what it leaves alone.
//   node --test working-styles/default/scripts/test/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkSection } from '../diary-check.mjs';

const bullets = (...lines) => lines.map((text, i) => ({ line: i + 1, text: `- ${text}` }));

test('diary: dated bullets in order are flagged', () => {
  const r = checkSection(bullets('A on 2026-11-01.', 'B on 2026-11-05.', 'C on 2026-11-10.', 'D on 2026-11-20.'));
  assert.match(r.join(' '), /date order/);
});

test('diary: dated bullets out of order or with gaps are not a run', () => {
  assert.deepEqual(checkSection(bullets('A on 2026-11-20.', 'B on 2026-11-05.', 'C no date.', 'D on 2026-11-30.', 'E on 2026-11-10.')), []);
});

test('diary: four bullets that report a conversation are flagged, three are not', () => {
  const said = ['Acme said A.', 'Acme replied B.', 'The client confirmed C.', 'Sam says D.'];
  assert.match(checkSection(bullets(...said)).join(' '), /said/);
  assert.deepEqual(checkSection(bullets(...said.slice(0, 3))), []);
});

test('diary: two clock times are raw readings', () => {
  assert.match(checkSection(bullets('The queue held 120 jobs at 12:05 UTC.', 'The queue held 40 jobs at 00:00:25 UTC.')).join(' '), /readings/);
});

test('diary: many dates alone are a status list, not a diary', () => {
  const r = checkSection(bullets('A as of 2026-11-20.', 'B as of 2026-11-02.', 'C as of 2026-11-15.', 'D as of 2026-11-01.', 'E as of 2026-11-26.', 'F plain.'));
  assert.deepEqual(r, []);
});

test('diary: a clean state section has no flag', () => {
  assert.deepEqual(checkSection(bullets('`retries` is how many times a job reruns.', 'A value of 0 means a failed job stops.')), []);
});

test('diary rows: a row that reports a conversation or holds two dates is refused', async () => {
  const { rowReasons } = await import('../diary-check.mjs');
  assert.deepEqual(rowReasons('| 2026-12-19 | The user confirmed the cut-off. |').map((r) => r.code), ['DIARY_SAID']);
  assert.deepEqual(rowReasons('| Fix the hook, moved on 2026-12-01 and 2026-12-10. | Agent |').map((r) => r.code), ['DIARY_DATES']);
});

test('diary rows: quoted words, code and one date pass', async () => {
  const { rowReasons } = await import('../diary-check.mjs');
  assert.deepEqual(rowReasons('| 2026-12-19 | Diary style is refused: "said/confirmed" history. `answers/` stays. |'), []);
  assert.deepEqual(rowReasons('| Check the hook. | Agent |'), []);
});

test('diary rows: the guard reads only staged status and decision files', async () => {
  const fs = await import('node:fs');
  const os = await import('node:os');
  const path = await import('node:path');
  const { diaryRows } = await import('../diary-check.mjs');
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'diary-'));
  fs.mkdirSync(path.join(root, 'workshop'));
  fs.writeFileSync(path.join(root, 'workshop/status.md'), '| Item | Owner |\n|---|---|\n| Acme said yes. | Builder |\n');
  const hits = diaryRows(['workshop/status.md', 'README.md'], root);
  assert.deepEqual(hits.map((h) => [h.code, h.line]), [['DIARY_SAID', 3]]);
  assert.deepEqual(diaryRows(['README.md'], root), []);
});

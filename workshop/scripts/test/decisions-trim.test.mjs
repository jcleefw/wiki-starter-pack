// Tests for the decision-trim flags: long rows, rows out of date order, overlapping rows in one topic, a path that is gone.
//   node --test workshop/scripts/test/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { decisionsTrim, DECISIONS_FILE } from '../decisions-trim.mjs';

function repo(body) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dtrim-'));
  spawnSync('git', ['init', '-q'], { cwd: dir });
  fs.mkdirSync(path.join(dir, 'scripts'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'workshop'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'scripts/real.mjs'), '');
  fs.writeFileSync(path.join(dir, DECISIONS_FILE), body);
  spawnSync('git', ['add', '.'], { cwd: dir });
  return dir;
}
const doc = (...rows) => `# Decisions\n\n## Checks\n\n| Date | Decision |\n|---|---|\n${rows.join('\n')}\n`;

test('decision trim: a row over 350 characters is flagged as long, a shorter one is not', () => {
  assert.match(decisionsTrim(repo(doc(`| 2026-12-01 | ${'word '.repeat(75)}|`)))[0].reason, /^long: \d+ characters/);
  assert.deepEqual(decisionsTrim(repo(doc(`| 2026-12-01 | ${'word '.repeat(60)}|`))), []);
});

test('decision trim: two rows in one topic that share most words are flagged, in different topics they are not', () => {
  const a = '| 2026-12-01 | The reviewer checks every changed diary page before commit. |';
  const b = '| 2026-12-02 | The reviewer checks every changed diary page before commit, again. |';
  assert.match(decisionsTrim(repo(doc(b, a)))[0].reason, /shares \d+% of its words with line/);
  assert.deepEqual(decisionsTrim(repo(`${doc(a)}\n## Other\n\n${b}\n`)), []);
});

test('decision trim: a named path that exists by path or by file name passes, a missing one is flagged', () => {
  const ok = '| 2026-12-01 | See `scripts/real.mjs` and `real.mjs`. |';
  const gone = '| 2026-12-02 | See `scripts/gone-check.mjs` for the rest. |';
  assert.deepEqual(decisionsTrim(repo(doc(ok))), []);
  assert.match(decisionsTrim(repo(doc(gone)))[0].reason, /names scripts\/gone-check\.mjs/);
});

test('decision trim: a row dated later than the row before it is flagged, newest first and a new table are not', () => {
  const older = '| 2026-12-01 | Alpha first. |';
  const newer = '| 2026-12-02 | Bravo second. |';
  const flags = decisionsTrim(repo(doc(older, newer)));
  assert.equal(flags.length, 1);
  assert.match(flags[0].reason, /^out of order: .*2026-12-01/);
  assert.match(flags[0].text, /Bravo/);
  const sameDay = '| 2026-12-01 | Gamma notes. |';
  assert.deepEqual(decisionsTrim(repo(doc(newer, older, sameDay))), []);
  assert.deepEqual(decisionsTrim(repo(`${doc(older)}\n## Other\n\n| Date | Decision |\n|---|---|\n${newer}\n`)), []);
});

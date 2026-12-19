// Tests for the decision-trim flags: long rows, overlapping rows in one topic, a path that is gone.
//   node --test working-styles/default/scripts/test/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { decisionsTrim } from '../decisions-trim.mjs';
import { DECISIONS_FILE } from '../decisions-check.mjs';

function repo(body) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dtrim-'));
  spawnSync('git', ['init', '-q'], { cwd: dir });
  fs.mkdirSync(path.join(dir, 'working-styles/default/scripts'), { recursive: true }); fs.mkdirSync(path.join(dir, 'workshop'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'working-styles/default/scripts/real.mjs'), '');
  fs.writeFileSync(path.join(dir, DECISIONS_FILE), body);
  spawnSync('git', ['add', '.'], { cwd: dir });
  return dir;
}
const doc = (...rows) => `# Decisions\n\n## Checks\n\n| Date | Decision |\n|---|---|\n${rows.join('\n')}\n`;

test('decision trim: a row over 300 characters is flagged as long', () => {
  const dir = repo(doc(`| 2026-12-01 | **Long.** ${'word '.repeat(70)}|`));
  assert.match(decisionsTrim(dir)[0].reason, /^long: \d+ characters/);
});

test('decision trim: two rows in one topic that share most words are flagged, in different topics they are not', () => {
  const a = '| 2026-12-01 | **Reviewer blocks diary pages.** The reviewer checks every changed diary page before commit. |';
  const b = '| 2026-12-02 | **Reviewer blocks diary pages again.** The reviewer checks every changed diary page before commit. |';
  assert.match(decisionsTrim(repo(doc(a, b)))[0].reason, /shares \d+% of its words with line/);
  assert.deepEqual(decisionsTrim(repo(`${doc(a)}\n## Other\n\n${b}\n`)), []);
});

test('decision trim: a named path that exists by path or by file name passes, a missing one is flagged', () => {
  const ok = '| 2026-12-01 | **One.** See `working-styles/default/scripts/real.mjs` and `real.mjs`. |';
  const gone = '| 2026-12-02 | **Two.** See `working-styles/default/scripts/gone-check.mjs` for the rest. |';
  assert.deepEqual(decisionsTrim(repo(doc(ok))), []);
  assert.match(decisionsTrim(repo(doc(gone)))[0].reason, /names working-styles\/default\/scripts\/gone-check\.mjs/);
});

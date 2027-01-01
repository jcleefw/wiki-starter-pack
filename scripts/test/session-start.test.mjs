// Tests for the session-start hook: it loads the open work and the decision topics.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { records, MAX_CHARS } from '../hooks/session-start.mjs';

function repo(files) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'session-start-'));
  fs.mkdirSync(path.join(dir, 'workshop'));
  for (const [name, text] of Object.entries(files)) fs.writeFileSync(path.join(dir, 'workshop', name), text);
  return dir;
}
const decisions = '# Decisions\n\nTopics: [Direction](#direction)\n\n| 2026-12-01 | A row that stays out. |\n';

test('the whole status file and only the Topics line are loaded', () => {
  const text = records(repo({ 'status.md': '# Status\n\n| Build the thing. | Builder |\n', 'decisions.md': decisions }));
  assert.match(text, /Build the thing/);
  assert.match(text, /Topics: \[Direction\]/);
  assert.doesNotMatch(text, /A row that stays out/);
});

test('a status file that is too long is named, not loaded', () => {
  const text = records(repo({ 'status.md': 'x'.repeat(MAX_CHARS), 'decisions.md': decisions }));
  assert.match(text, /Read it in full before you answer/);
  assert.match(text, /Topics:/);
  assert.ok(text.length < 1000);
});

test('a repo with no record files prints nothing', () => {
  assert.equal(records(repo({})), '');
});

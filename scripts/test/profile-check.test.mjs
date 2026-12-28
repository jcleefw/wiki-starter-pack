// Tests for the prompt hook: it turns on the guard in a fresh clone, and asks for a missing profile answer.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { ensureHooksPath, profileReminder } from '../hooks/profile-check.mjs';

const sh = (dir, args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8' });
function repo({ hooksDir = true } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'profile-check-'));
  sh(dir, ['init', '-q', '-b', 'work']);
  if (hooksDir) fs.mkdirSync(path.join(dir, '.githooks'));
  return dir;
}

test('a fresh clone gets core.hooksPath set to .githooks, once', () => {
  const dir = repo();
  assert.equal(ensureHooksPath(dir), true);
  assert.equal(sh(dir, ['config', 'core.hooksPath']).trim(), '.githooks');
  assert.equal(ensureHooksPath(dir), false);
});

test('a hooksPath the clone already set is left alone', () => {
  const dir = repo();
  sh(dir, ['config', 'core.hooksPath', 'my-hooks']);
  assert.equal(ensureHooksPath(dir), false);
  assert.equal(sh(dir, ['config', 'core.hooksPath']).trim(), 'my-hooks');
});

test('a repo with no .githooks folder is left alone', () => {
  const dir = repo({ hooksDir: false });
  assert.equal(ensureHooksPath(dir), false);
});

test('the reminder asks for USER_TYPE, USER_NAME and TIMEZONE until all are saved', () => {
  const dir = repo();
  assert.match(profileReminder(dir), /USER_TYPE/);
  fs.mkdirSync(path.join(dir, '.agents'));
  fs.writeFileSync(path.join(dir, '.agents/profile.local.env'), 'USER_TYPE=builder\n');
  assert.match(profileReminder(dir), /USER_NAME/);
  fs.writeFileSync(path.join(dir, '.agents/profile.local.env'), 'USER_TYPE=builder\nUSER_NAME=Quilla\n');
  assert.match(profileReminder(dir), /TIMEZONE/);
  fs.writeFileSync(path.join(dir, '.agents/profile.local.env'), 'USER_TYPE=builder\nUSER_NAME=Quilla\nTIMEZONE=UTC\n');
  assert.equal(profileReminder(dir), '');
});

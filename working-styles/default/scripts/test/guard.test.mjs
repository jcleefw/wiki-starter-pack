import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { guard, main } from '../guard.mjs';

const sh = (dir, args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8' });
function repo(branch) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'guard-'));
  sh(dir, ['init', '-q', '-b', branch]);
  fs.mkdirSync(path.join(dir, 'workshop'), { recursive: true });
  return dir;
}

test('guard: a count in a workshop file blocks the commit', () => {
  const dir = repo('work');
  fs.writeFileSync(path.join(dir, 'workshop/status.md'), '# Status\n\n- Twelve pages left to write.\n');
  const { errors } = guard({ root: dir, files: ['workshop/status.md'] });
  assert.ok(errors.length >= 1);
});

test('guard: a plain workshop file passes', () => {
  const dir = repo('work');
  fs.writeFileSync(path.join(dir, 'workshop/status.md'), '# Status\n\n- Write the seed pages.\n');
  assert.deepEqual(guard({ root: dir, files: ['workshop/status.md'] }).errors, []);
});

test('guard: a commit on main is refused', () => {
  const dir = repo('main');
  assert.equal(main(['--root', dir]), 1);
});

test('guard: a staged file with a private word is blocked, without naming the word', () => {
  const dir = repo('work');
  fs.mkdirSync(path.join(dir, '.agents'), { recursive: true });
  fs.writeFileSync(path.join(dir, '.agents/blocklist.local.txt'), '# private\nZorblax\n');
  fs.writeFileSync(path.join(dir, 'workshop/status.md'), '# Status\n\n- Test on the zorblax wiki.\n');
  const { errors } = guard({ root: dir, files: ['workshop/status.md'] });
  assert.equal(errors[0].code, 'PRIVATE_WORD');
  assert.equal(errors[0].line, 3);
  assert.doesNotMatch(errors[0].msg, /zorblax/i);
  fs.writeFileSync(path.join(dir, 'workshop/status.md'), '# Status\n\n- Test on zorblaxed data.\n');
  assert.deepEqual(guard({ root: dir, files: ['workshop/status.md'] }).errors, []);
});

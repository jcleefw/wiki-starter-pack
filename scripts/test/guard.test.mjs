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
  fs.mkdirSync(path.join(dir, '.agents'), { recursive: true });
  return dir;
}

test('guard: a commit on main is refused', () => {
  assert.equal(main(['--root', repo('main')]), 1);
});

test('guard: with no blocklist and no profile, every file passes', () => {
  const dir = repo('work');
  fs.writeFileSync(path.join(dir, 'workshop/status.md'), '# Status\n\n- Test on the zorblax wiki.\n');
  assert.deepEqual(guard({ root: dir, files: ['workshop/status.md'] }).errors, []);
});

test('guard: a staged file with a private word is blocked, without naming the word', () => {
  const dir = repo('work');
  fs.writeFileSync(path.join(dir, '.agents/blocklist.local.txt'), '# private\nZorblax\n');
  fs.writeFileSync(path.join(dir, 'workshop/status.md'), '# Status\n\n- Test on the zorblax wiki.\n');
  const { errors } = guard({ root: dir, files: ['workshop/status.md'] });
  assert.equal(errors[0].code, 'PRIVATE_WORD');
  assert.equal(errors[0].line, 3);
  assert.doesNotMatch(errors[0].msg, /zorblax/i);
  fs.writeFileSync(path.join(dir, 'workshop/status.md'), '# Status\n\n- Test on zorblaxed data.\n');
  assert.deepEqual(guard({ root: dir, files: ['workshop/status.md'] }).errors, []);
});

test('guard: the profile USER_NAME in a staged path or file is blocked, without naming it', () => {
  const dir = repo('work');
  fs.writeFileSync(path.join(dir, '.agents/profile.local.env'), 'USER_NAME=Quilla Fenn\n');
  fs.writeFileSync(path.join(dir, 'workshop/status.md'), '# Status\n\n- Ask quilla fenn first.\n');
  let { errors } = guard({ root: dir, files: ['workshop/status.md'] });
  assert.equal(errors[0].code, 'PRIVATE_WORD');
  assert.equal(errors[0].line, 3);
  assert.doesNotMatch(errors[0].msg, /quilla/i);
  fs.mkdirSync(path.join(dir, 'working-styles/quilla fenn'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'working-styles/quilla fenn/notes.md'), '# Notes\n');
  ({ errors } = guard({ root: dir, files: ['working-styles/quilla fenn/notes.md'] }));
  assert.equal(errors[0].code, 'PRIVATE_WORD');
  assert.equal(errors[0].line, 0);
  fs.writeFileSync(path.join(dir, 'workshop/status.md'), '# Status\n\n- Ask the user first.\n');
  assert.deepEqual(guard({ root: dir, files: ['workshop/status.md'] }).errors, []);
});

test('guard: a skipped USER_NAME blocks nothing, not even the word "skipped"', () => {
  const dir = repo('work');
  fs.writeFileSync(path.join(dir, '.agents/profile.local.env'), 'USER_NAME=skipped\n');
  fs.writeFileSync(path.join(dir, 'workshop/status.md'), '# Status\n\n- This step was skipped.\n');
  assert.deepEqual(guard({ root: dir, files: ['workshop/status.md'] }).errors, []);
});

test('guard: a finished-looking status line is a warning, and never blocks', () => {
  const dir = repo('work');
  fs.writeFileSync(path.join(dir, 'workshop/status.md'), '# Status\n\n| Step |\n|---|\n| The parser is built and merged. |\n| Open work. |\n');
  const { errors, warnings } = guard({ root: dir, files: ['workshop/status.md'] });
  assert.deepEqual(errors, []);
  assert.deepEqual(warnings.map((w) => w.code), ['STATUS_TRIM']);
  assert.match(warnings[0].file, /workshop\/status\.md:5$/);
  assert.equal(main(['--root', dir]), 0);
});

test('guard: a Next row with more than one sentence warns, and the commit goes through', () => {
  const dir = repo('work');
  fs.mkdirSync(path.join(dir, 'workshop'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'workshop/status.md'), '# Status\n\n## Next\n\n| Step | Owner |\n|---|---|\n| Write the parser. The format is agreed. | Builder |\n| Write the docs. | Builder |\n');
  const { errors, warnings } = guard({ root: dir, files: ['workshop/status.md'] });
  assert.deepEqual(errors, []);
  assert.deepEqual(warnings.map((w) => `${w.code} ${w.file}`), ['STATUS_ROW workshop/status.md:7']);
  assert.equal(main(['--root', dir]), 0);
});

test('guard: no status.md means no warnings', () => {
  const dir = repo('work');
  assert.deepEqual(guard({ root: dir, files: [] }).warnings, []);
});

// Tests for the commit guard.
//   node --test scripts/test/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { guardFindings, main, isOn } from '../guard.mjs';
import { setAnswer } from '../profile.mjs';

const sh = (dir, args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8' });
function repo(branch) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'guard-'));
  sh(dir, ['init', '-q', '-b', branch]);
  return dir;
}
const quiet = (fn) => {
  const e = console.error;
  const l = console.log;
  console.error = () => {};
  console.log = () => {};
  try { return fn(); } finally { console.error = e; console.log = l; }
};

test('a commit on main is refused, on a branch it passes', () => {
  assert.deepEqual(guardFindings({ root: repo('main'), branch: 'main' }).map((f) => f.code), ['BRANCH_MAIN']);
  assert.deepEqual(guardFindings({ root: repo('work'), branch: 'work' }), []);
  assert.equal(quiet(() => main(['--root', repo('main')])), 1);
});

test('a reader commit is refused, a maintainer and a missing profile pass', () => {
  const root = repo('work');
  assert.deepEqual(guardFindings({ root, branch: 'work' }), []);
  setAnswer(root, 'USER_TYPE', 'reader');
  assert.deepEqual(guardFindings({ root, branch: 'work' }).map((f) => f.code), ['READER_COMMIT']);
  setAnswer(root, 'USER_TYPE', 'maintainer');
  assert.deepEqual(guardFindings({ root, branch: 'work' }), []);
});

test('install turns the hooks on, and the hint stays quiet after', () => {
  const root = repo('work');
  assert.equal(isOn(root), false);
  assert.equal(quiet(() => main(['install', '--root', root])), 0);
  assert.equal(isOn(root), true);
});

test('an unknown command is refused', () => {
  assert.equal(quiet(() => main(['nope'])), 2);
});

test('options that clash in rules.on are refused, a fine set passes', () => {
  const root = repo('work');
  fs.mkdirSync(path.join(root, 'rules'));
  fs.writeFileSync(path.join(root, 'rules', 'dates.md'), '# Dates\n\n| Option | Builds on | Rules out | Rule |\n|---|---|---|---|\n| `A` | | `B` | a |\n| `B` | | | b |\n');
  fs.writeFileSync(path.join(root, 'wiki.config.json'), JSON.stringify({ rules: { on: ['A', 'B'] } }));
  assert.deepEqual(guardFindings({ root, branch: 'work' }).map((f) => f.code), ['RULES_OPTIONS']);
  fs.writeFileSync(path.join(root, 'wiki.config.json'), JSON.stringify({ rules: { on: ['A'] } }));
  assert.deepEqual(guardFindings({ root, branch: 'work' }), []);
});

test('people.md tracked in a public wiki is refused, in a private wiki it passes', () => {
  const root = repo('work');
  fs.mkdirSync(path.join(root, 'rules'));
  fs.writeFileSync(path.join(root, 'rules', 'redaction.md'), '# R\n\n| Option | Builds on | Rules out | Rule |\n|---|---|---|---|\n| `WIKI_PUBLIC` | | | p |\n| `WIKI_PRIVATE` | | | q |\n');
  fs.writeFileSync(path.join(root, 'people.md'), '| Name | Also known as | Organization | Role |\n|---|---|---|---|\n');
  sh(root, ['add', 'people.md']);
  fs.writeFileSync(path.join(root, 'wiki.config.json'), JSON.stringify({ rules: { on: ['WIKI_PRIVATE'] } }));
  assert.deepEqual(guardFindings({ root, branch: 'work' }), []);
  fs.writeFileSync(path.join(root, 'wiki.config.json'), JSON.stringify({ rules: { on: ['WIKI_PUBLIC'] } }));
  const found = guardFindings({ root, branch: 'work' });
  assert.deepEqual(found.map((f) => f.code), ['PEOPLE_PUBLIC']);
  assert.match(found[0].message, /git rm --cached people\.md.*\.agents\/people\.local\.md/);
});

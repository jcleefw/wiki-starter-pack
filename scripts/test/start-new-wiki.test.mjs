// Tests for the generator.
//   node --test scripts/test/
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { startNewWiki, PAGE_FOLDERS } from '../start-new-wiki.mjs';

const GEN = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'start-new-wiki.mjs');

before(() => {
  // The first commit needs an author. A test machine may have none.
  Object.assign(process.env, {
    GIT_AUTHOR_NAME: 'Test', GIT_AUTHOR_EMAIL: 'test@example.com',
    GIT_COMMITTER_NAME: 'Test', GIT_COMMITTER_EMAIL: 'test@example.com',
  });
});

const tmp = () => path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'wiki-gen-')), 'wiki');
const git = (root, ...args) => spawnSync('git', args, { cwd: root, encoding: 'utf8' }).stdout.trim();

test('generator: copies the pack, keeps symlinks as links, and adds the first knowledge area', () => {
  const root = startNewWiki({ target: tmp(), knowledgeArea: 'payments', owner: 'Platform team' });
  for (const f of ['AGENTS.md', 'wiki.config.json', 'scripts/check.mjs', '.githooks/pre-commit', 'installed.md']) {
    assert.ok(fs.existsSync(path.join(root, f)), f);
  }
  assert.ok(fs.lstatSync(path.join(root, '.claude/skills')).isSymbolicLink());
  assert.equal(fs.readlinkSync(path.join(root, '.claude/skills')), '../.agents/skills');
  assert.ok(fs.statSync(path.join(root, '.githooks/pre-commit')).mode & 0o100, 'pre-commit stays executable');

  const area = path.join(root, 'knowledge-areas', 'payments');
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(area, 'knowledge-area.json'), 'utf8')), { name: 'payments', parent: null, owner: 'Platform team' });
  assert.match(fs.readFileSync(path.join(area, 'decisions.md'), 'utf8'), /\nTopics:\n$/);
  assert.match(fs.readFileSync(path.join(area, 'index.md'), 'utf8'), /No pages yet\./);
  for (const sub of ['sources', ...PAGE_FOLDERS.map((p) => `pages/${p}`)]) assert.ok(fs.existsSync(path.join(area, sub, '.gitkeep')), sub);
});

test('generator: one commit on main, nothing left over, the guard on, and check clean', () => {
  const root = startNewWiki({ target: tmp(), knowledgeArea: 'demo' });
  assert.equal(git(root, 'rev-list', '--count', 'HEAD'), '1');
  assert.equal(git(root, 'branch', '--show-current'), 'main');
  assert.equal(git(root, 'status', '--porcelain'), '');
  assert.equal(git(root, 'config', '--get', 'core.hooksPath'), '.githooks');
  assert.ok(git(root, 'ls-files').split('\n').includes('knowledge-areas/demo/pages/how-to/.gitkeep'));
  const r = spawnSync(process.execPath, ['scripts/check.mjs'], { cwd: root, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /check: clean/);
});

test('generator: the guard refuses the next commit on main', () => {
  const root = startNewWiki({ target: tmp(), knowledgeArea: 'demo' });
  fs.writeFileSync(path.join(root, 'notes.md'), 'x\n');
  spawnSync('git', ['add', 'notes.md'], { cwd: root });
  const r = spawnSync('git', ['commit', '-m', 'x'], { cwd: root, encoding: 'utf8' });
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /BRANCH_MAIN/);
});

test('generator: refuses a bad name, a folder that is not empty, and a folder inside the starter pack', () => {
  assert.throws(() => startNewWiki({ target: tmp(), knowledgeArea: 'Payments' }), /lower case/);
  assert.throws(() => startNewWiki({ target: tmp() }), /--knowledge-area/);
  const full = tmp();
  fs.mkdirSync(full);
  fs.writeFileSync(path.join(full, 'x'), '');
  assert.throws(() => startNewWiki({ target: full, knowledgeArea: 'demo' }), /not empty/);
  assert.throws(() => startNewWiki({ target: path.join(path.dirname(GEN), 'nested'), knowledgeArea: 'demo' }), /outside the starter-pack/);
});

test('generator: the command line prints usage on a bad argument', () => {
  const r = spawnSync(process.execPath, [GEN, tmp(), '--knowledge-area', 'demo', '--bogus'], { encoding: 'utf8' });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /unknown argument --bogus[\s\S]*usage:/);
});

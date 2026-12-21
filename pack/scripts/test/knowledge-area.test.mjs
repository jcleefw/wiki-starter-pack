// Tests for adding a knowledge area.
//   node --test scripts/test/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { writeKnowledgeArea, PAGE_FOLDERS } from '../knowledge-area.mjs';
import { checkWiki } from '../check.mjs';
import { guardFindings } from '../guard.mjs';

const SCRIPTS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function makeWiki() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'wiki-area-'));
  fs.writeFileSync(path.join(root, 'wiki.config.json'), '{}');
  return root;
}

test('new: writes the folder, its json, an empty Topics line and a .gitkeep in each folder', () => {
  const root = makeWiki();
  const files = writeKnowledgeArea(root, 'payments', 'Platform team');
  const dir = path.join(root, 'knowledge-areas', 'payments');
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dir, 'knowledge-area.json'), 'utf8')), { name: 'payments', parent: null, owner: 'Platform team' });
  assert.match(fs.readFileSync(path.join(dir, 'decisions.md'), 'utf8'), /\nTopics:\n$/);
  for (const sub of ['sources', ...PAGE_FOLDERS.map((p) => `pages/${p}`)]) {
    assert.ok(files.includes(`knowledge-areas/payments/${sub}/.gitkeep`), sub);
  }
});

test('new: check is clean, and the guard lets every file it wrote commit', () => {
  const root = makeWiki();
  const files = writeKnowledgeArea(root, 'payments');
  assert.deepEqual(checkWiki({ root }), []);
  assert.deepEqual(guardFindings({ root, staged: files, branch: 'work' }), []);
});

test('new: refuses a bad name and a knowledge area that exists', () => {
  const root = makeWiki();
  assert.throws(() => writeKnowledgeArea(root, 'Payments'), /lower case/);
  writeKnowledgeArea(root, 'payments');
  assert.throws(() => writeKnowledgeArea(root, 'payments'), /already exists/);
});

test('new: the command line prints the files to stage, and usage on a bad call', () => {
  const root = makeWiki();
  fs.mkdirSync(path.join(root, 'scripts'));
  for (const f of fs.readdirSync(SCRIPTS).filter((f) => f.endsWith('.mjs'))) fs.copyFileSync(path.join(SCRIPTS, f), path.join(root, 'scripts', f));
  const ok = spawnSync(process.execPath, ['scripts/knowledge-area.mjs', 'new', 'demo', '--owner', 'Ops'], { cwd: root, encoding: 'utf8' });
  assert.equal(ok.status, 0, ok.stderr);
  assert.match(ok.stdout, /knowledge-areas\/demo\/decisions\.md/);
  const bad = spawnSync(process.execPath, ['scripts/knowledge-area.mjs', 'add', 'demo'], { cwd: root, encoding: 'utf8' });
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /usage:/);
});

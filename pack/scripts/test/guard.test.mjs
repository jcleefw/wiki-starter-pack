// Tests for the commit guard: the branch rule, pages outside an ingest, source patterns and check findings.
//   node --test scripts/test/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { guardFindings } from '../guard.mjs';

const SCRIPTS = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

function makeWiki() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'wiki-guard-'));
  const write = (rel, text) => {
    const f = path.join(root, rel);
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, text);
  };
  write('wiki.config.json', '{ "timestamps": { "format": "YYYY-MM-DD HH:mm" } }');
  write('knowledge-areas/demo/knowledge-area.json', '{ "name": "demo" }\n');
  return { root, write };
}

const codes = (findings) => findings.map((f) => f.code).sort();
const run = (root, staged, branch = 'work') => guardFindings({ root, staged, branch });

test('a commit on main or master is refused', () => {
  const { root } = makeWiki();
  assert.deepEqual(codes(run(root, [], 'main')), ['BRANCH_MAIN']);
  assert.deepEqual(codes(run(root, [], 'master')), ['BRANCH_MAIN']);
  assert.deepEqual(codes(run(root, [], 'work')), []);
});

test('pages, index, log and ingested.json commit only while an ingest of their knowledgeArea runs', () => {
  const { root, write } = makeWiki();
  write('knowledge-areas/demo/pages/subjects/a.md', '---\ntitle: A\nupdated: "2026-03-02 10:00"\nsummary: A\n---\nText.\n');
  write('knowledge-areas/demo/log.md', '# Log\n');
  const staged = ['knowledge-areas/demo/pages/subjects/a.md', 'knowledge-areas/demo/log.md'];
  assert.deepEqual(codes(run(root, staged)), ['PAGE_OUTSIDE_INGEST', 'PAGE_OUTSIDE_INGEST']);
  write('knowledge-areas/demo/.ingest.json', '{}');
  assert.deepEqual(codes(run(root, staged)), []);
});

test('a .gitkeep under pages/ commits without an ingest, so a knowledge area added by hand keeps its folders', () => {
  const { root, write } = makeWiki();
  write('knowledge-areas/demo/pages/how-to/.gitkeep', '');
  assert.deepEqual(codes(run(root, ['knowledge-areas/demo/pages/how-to/.gitkeep'])), []);
});

test('a staged source that still holds a pattern is refused, with its line', () => {
  const { root, write } = makeWiki();
  write('knowledge-areas/demo/sources/notes.md', '---\nadded: "2026-03-02 10:00"\n---\nMail ops@example.com\n');
  const f = run(root, ['knowledge-areas/demo/sources/notes.md']);
  assert.deepEqual(f.map((x) => `${x.code} ${x.line}`), ['SOURCE_PATTERN 4']);
});

test('check findings count only in staged files', () => {
  const { root, write } = makeWiki();
  write('knowledge-areas/demo/sources/a.md', 'No front matter.\n');
  write('knowledge-areas/demo/sources/b.md', '---\nadded: "2026-03-02 10:00"\n---\nFine.\n');
  assert.deepEqual(codes(run(root, ['knowledge-areas/demo/sources/b.md'])), []);
  assert.deepEqual(codes(run(root, ['knowledge-areas/demo/sources/a.md'])), ['FRONT_MATTER_FIELD']);
});

test('a reader is refused every commit, and a missing profile does not block', () => {
  const { root, write } = makeWiki();
  assert.deepEqual(codes(run(root, [])), []);
  write('.agents/profile.local.env', 'USER_TYPE=reader\n');
  assert.deepEqual(codes(run(root, [])), ['READER_COMMIT']);
  write('.agents/profile.local.env', 'USER_TYPE=maintainer\n');
  assert.deepEqual(codes(run(root, [])), []);
});

test('a stale path in AGENTS.md is refused on any commit', () => {
  const { root, write } = makeWiki();
  write('AGENTS.md', 'Rules: `rules/writing-rules.md`.\n');
  assert.deepEqual(codes(run(root, [])), ['MAP_STALE']);
  write('rules/writing-rules.md', '# Writing rules\n');
  assert.deepEqual(codes(run(root, [])), []);
});

test('the pre-commit hook blocks a bad commit and lets a good one through', () => {
  const { root, write } = makeWiki();
  fs.cpSync(SCRIPTS, path.join(root, 'scripts'), { recursive: true, filter: (src) => !src.includes(`${path.sep}test`) });
  write('.githooks/pre-commit', '#!/bin/sh\nexec node scripts/guard.mjs\n');
  fs.chmodSync(path.join(root, '.githooks/pre-commit'), 0o755);
  const git = (...args) => spawnSync('git', args, { cwd: root, encoding: 'utf8' });
  git('init', '-q', '-b', 'work');
  git('config', 'user.email', 'test@example.invalid');
  git('config', 'user.name', 'Test');
  assert.equal(spawnSync('node', ['scripts/guard.mjs', 'install'], { cwd: root }).status, 0);
  git('add', '.');
  assert.equal(git('commit', '-q', '-m', 'seed').status, 0);
  write('knowledge-areas/demo/sources/bad.md', '---\nadded: "2026-03-02 10:00"\n---\nKey AKIAABCDEFGHIJKLMNOP\n');
  git('add', 'knowledge-areas/demo/sources/bad.md');
  const r = git('commit', '-q', '-m', 'bad');
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /SOURCE_PATTERN/);
});

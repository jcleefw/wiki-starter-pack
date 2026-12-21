// Tests for the ingest step: start, the reviewer's verdict, finish and stop.
//   node --test scripts/test/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { ingestStart, ingestVerdict, ingestFinish, ingestStop, ingestFootnotes, ingestPages, buildIndex, LOCK_FILE, STATE_FILE } from '../ingest.mjs';
import { renumberFootnotes, positionalPhrases } from '../lib.mjs';

const NOW = new Date(Date.UTC(2026, 2, 2, 23, 5));
const ZONE = 'UTC';

function git(cwd, ...args) {
  const r = spawnSync('git', args, { cwd, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  return r.stdout;
}

// A wiki with one knowledge area, "demo", and two committed sources.
function makeWiki() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'wiki-ingest-'));
  const knowledgeArea = path.join(root, 'knowledge-areas', 'demo');
  const write = (rel, text) => {
    const f = path.join(knowledgeArea, rel);
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, text);
  };
  fs.writeFileSync(path.join(root, 'wiki.config.json'), '{ "timestamps": { "format": "YYYY-MM-DD HH:mm" } }');
  fs.writeFileSync(path.join(root, '.gitignore'), 'knowledge-areas/*/held/\nknowledge-areas/*/.ingest.json\n');
  write('knowledge-area.json', '{ "name": "demo", "parent": null }\n');
  write('sources/a.md', '---\nadded: "2026-03-01 10:00"\n---\nThe API has a rate limit.\n');
  write('sources/.gitkeep', ''); // a new knowledge area's folder keeper: never a source
  write('sources/b.md', '---\nadded: "2026-03-01 10:00"\n---\nThe sandbox resets nightly.\n');
  git(root, 'init', '-q');
  git(root, 'config', 'user.email', 'test@example.invalid');
  git(root, 'config', 'user.name', 'Test');
  git(root, 'add', '.');
  git(root, 'commit', '-q', '-m', 'seed');
  const commit = (msg) => { git(root, 'add', '.'); git(root, 'commit', '-q', '-m', msg); };
  const read = (rel) => fs.readFileSync(path.join(knowledgeArea, rel), 'utf8');
  return { root, knowledgeArea, write, commit, read };
}

const page = (title, body) => `---\ntitle: ${title}\nupdated: "2026-03-02 23:05"\nsummary: About ${title}\n---\n\n${body}\n`;
const opts = (root) => ({ root, knowledgeArea: 'demo', now: NOW, timeZone: ZONE });

test('start lists the changed sources and takes the lock', () => {
  const { root, knowledgeArea } = makeWiki();
  const r = ingestStart(opts(root));
  assert.deepEqual(r.sources, ['sources/a.md', 'sources/b.md']);
  assert.deepEqual(r.removed, []);
  assert.ok(fs.existsSync(path.join(knowledgeArea, LOCK_FILE)));
  assert.throws(() => ingestStart(opts(root)), /still running/);
});

test('finish with no page change commits the log and state, and the next start finds nothing', () => {
  const { root, knowledgeArea, read } = makeWiki();
  ingestStart(opts(root));
  const r = ingestFinish({ ...opts(root), summary: 'Read both sources, no facts for the pages' });
  assert.ok(r.committed.includes('knowledge-areas/demo/log.md'));
  assert.ok(!fs.existsSync(path.join(knowledgeArea, LOCK_FILE)));
  assert.match(read('log.md'), /## 2026-03-02 23:05\n\nRead both sources, no facts for the pages\n\n- Sources read: `sources\/a.md`, `sources\/b.md`\n- Pages changed: none\n/);
  assert.deepEqual(Object.keys(JSON.parse(read(STATE_FILE))), ['sources/a.md', 'sources/b.md']);
  assert.equal(git(root, 'status', '--porcelain'), '');
  assert.equal(ingestStart(opts(root)).nothing, true);
});

test('a changed page needs an agree verdict on the pages as they are now', () => {
  const { root, write, read } = makeWiki();
  ingestStart(opts(root));
  assert.throws(() => ingestVerdict({ ...opts(root), verdict: 'agree' }), /no page changed/);
  write('pages/subjects/api.md', page('API', 'The API has a rate limit.[^1]\n\n[^1]: sources/a.md'));
  assert.throws(() => ingestFinish({ ...opts(root), summary: 'API page' }), /has not judged/);
  ingestVerdict({ ...opts(root), verdict: 'block' });
  assert.throws(() => ingestFinish({ ...opts(root), summary: 'API page' }), /blocked/);
  ingestVerdict({ ...opts(root), verdict: 'agree' });
  write('pages/subjects/api.md', page('API', 'The API has a strict rate limit.[^1]\n\n[^1]: sources/a.md'));
  assert.throws(() => ingestFinish({ ...opts(root), summary: 'API page' }), /changed after the review/);
  ingestVerdict({ ...opts(root), verdict: 'agree' });
  const r = ingestFinish({ ...opts(root), summary: 'API page' });
  assert.ok(r.committed.includes('knowledge-areas/demo/pages/subjects/api.md'));
  assert.match(read('index.md'), /## subjects\n\n- \[API\]\(pages\/subjects\/api.md\)/);
  assert.match(read('log.md'), /- Pages changed: `pages\/subjects\/api.md`/);
  assert.equal(git(root, 'log', '-1', '--format=%s').trim(), 'ingest demo: API page');
});

test('a check problem keeps the lock and commits nothing', () => {
  const { root, knowledgeArea, write } = makeWiki();
  ingestStart(opts(root));
  write('pages/subjects/api.md', page('API', 'A fact.[^1]\n\n[^1]: sources/missing.md'));
  ingestVerdict({ ...opts(root), verdict: 'agree' });
  assert.throws(() => ingestFinish({ ...opts(root), summary: 'API page' }), /FOOTNOTE_BROKEN/);
  assert.ok(fs.existsSync(path.join(knowledgeArea, LOCK_FILE)));
  assert.equal(git(root, 'log', '--format=%s').trim(), 'seed');
});

test('a changed or removed source is listed with the pages that cite it', () => {
  const { root, write, commit } = makeWiki();
  ingestStart(opts(root));
  write('pages/subjects/api.md', page('API', 'Rate limit.[^1] Nightly reset.[^2]\n\n[^1]: sources/a.md\n[^2]: sources/b.md'));
  ingestVerdict({ ...opts(root), verdict: 'agree' });
  ingestFinish({ ...opts(root), summary: 'API page' });
  write('sources/a.md', '---\nadded: "2026-03-03 10:00"\n---\nThe API has no rate limit now.\n');
  fs.rmSync(path.join(root, 'knowledge-areas/demo/sources/b.md'));
  commit('change a, remove b');
  const r = ingestStart(opts(root));
  assert.deepEqual(r.sources, ['sources/a.md']);
  assert.deepEqual(r.removed, ['sources/b.md']);
  assert.deepEqual(r.pages, ['pages/subjects/api.md']);
});

test('start refuses uncommitted pages, and reports uncommitted sources without reading them', () => {
  const { root, write } = makeWiki();
  write('sources/c.md', 'Not added yet.\n');
  const r = ingestStart(opts(root));
  assert.deepEqual(r.sources, ['sources/a.md', 'sources/b.md']);
  assert.deepEqual(r.uncommitted, ['sources/c.md']);
  ingestStop(opts(root));
  write('pages/subjects/draft.md', page('Draft', 'Text.'));
  assert.throws(() => ingestStart(opts(root)), /uncommitted changes the ingest would mix in/);
});

test('stop releases the lock and leaves the page changes', () => {
  const { root, knowledgeArea, write } = makeWiki();
  ingestStart(opts(root));
  write('pages/subjects/api.md', page('API', 'Text.'));
  assert.deepEqual(ingestStop(opts(root)).left, ['knowledge-areas/demo/pages/subjects/api.md']);
  assert.ok(!fs.existsSync(path.join(knowledgeArea, LOCK_FILE)));
  assert.throws(() => ingestStop(opts(root)), /no ingest/);
});

test('buildIndex groups pages by folder', () => {
  const { knowledgeArea, write } = makeWiki();
  assert.match(buildIndex(knowledgeArea), /No pages yet\./);
  write('pages/how-to/run.md', page('Run it', 'Text.'));
  write('pages/subjects/api.md', page('API [v2]', 'Text.'));
  const index = buildIndex(knowledgeArea);
  assert.match(index, /## how-to\n\n- \[Run it\]\(pages\/how-to\/run.md\): About Run it\n\n## subjects\n\n- \[API \\\[v2\\\]\]\(pages\/subjects\/api.md\): About API \[v2\]/);
});

test('a refused commit undoes the log entry and keeps the lock', () => {
  const { root, knowledgeArea, read } = makeWiki();
  ingestStart(opts(root));
  const hook = path.join(root, '.git', 'hooks', 'pre-commit');
  fs.writeFileSync(hook, '#!/bin/sh\necho refused >&2\nexit 1\n');
  fs.chmodSync(hook, 0o755);
  assert.throws(() => ingestFinish({ ...opts(root), summary: 'Nothing' }), /commit was refused[\s\S]*refused/);
  assert.ok(!fs.existsSync(path.join(knowledgeArea, 'log.md')));
  assert.ok(!fs.existsSync(path.join(knowledgeArea, STATE_FILE)));
  assert.ok(fs.existsSync(path.join(knowledgeArea, LOCK_FILE)));
  fs.rmSync(hook);
  ingestFinish({ ...opts(root), summary: 'Nothing' });
  assert.equal((read('log.md').match(/^## /gm) || []).length, 1);
});

test('an answer run takes the lock with no sources and commits only an answer page', () => {
  const { root, knowledgeArea, write, read } = makeWiki();
  ingestStart(opts(root));
  ingestFinish({ ...opts(root), summary: 'Read both sources' });
  assert.equal(ingestStart({ ...opts(root), answer: true }).kind, 'answer');
  assert.throws(() => ingestFinish({ ...opts(root), summary: 'Rate limits' }), /no page changed in this answer run/);
  write('pages/subjects/api.md', page('API', 'Text.'));
  write('pages/answers/rate-limits.md', page('Rate limits', 'The API has a rate limit.[^1]\n\n[^1]: sources/a.md'));
  ingestVerdict({ ...opts(root), verdict: 'agree' });
  assert.throws(() => ingestFinish({ ...opts(root), summary: 'Rate limits' }), /changes only pages\/answers\//);
  fs.rmSync(path.join(knowledgeArea, 'pages/subjects'), { recursive: true });
  ingestVerdict({ ...opts(root), verdict: 'agree' });
  ingestFinish({ ...opts(root), summary: 'Rate limits' });
  assert.equal(git(root, 'log', '-1', '--format=%s').trim(), 'answer demo: Rate limits');
  assert.match(read('index.md'), /## answers\n\n- \[Rate limits\]\(pages\/answers\/rate-limits.md\)/);
});

test('a fix run takes the lock with no sources and commits any changed page', () => {
  const { root, write } = makeWiki();
  ingestStart(opts(root));
  ingestFinish({ ...opts(root), summary: 'Read both sources' });
  assert.throws(() => ingestStart({ ...opts(root), answer: true, fix: true }), /two kinds of run/);
  assert.equal(ingestStart({ ...opts(root), fix: true }).kind, 'fix');
  write('pages/subjects/api.md', page('API', 'The API has a rate limit.[^1]\n\n[^1]: sources/a.md'));
  ingestVerdict({ ...opts(root), verdict: 'agree' });
  ingestFinish({ ...opts(root), summary: 'Fix the API page' });
  assert.equal(git(root, 'log', '-1', '--format=%s').trim(), 'fix demo: Fix the API page');
});

test('start splits the changed sources into groups of ingest.groupSize, in name order', () => {
  const { root, write, commit } = makeWiki();
  fs.writeFileSync(path.join(root, 'wiki.config.json'), '{ "ingest": { "groupSize": 1 } }');
  write('sources/c.md', '---\nadded: "2026-03-01 10:00"\n---\nA third fact.\n');
  commit('third source');
  const r = ingestStart(opts(root));
  assert.deepEqual(r.groups, [['sources/a.md'], ['sources/b.md'], ['sources/c.md']]);
});

test('pages lists only the pages changed since the last verdict', () => {
  const { root, write } = makeWiki();
  ingestStart(opts(root));
  write('pages/subjects/api.md', page('API', 'The API has a rate limit.[^1]\n\n[^1]: sources/a.md'));
  assert.deepEqual(ingestPages(opts(root)).pages, ['knowledge-areas/demo/pages/subjects/api.md']);
  ingestVerdict({ ...opts(root), verdict: 'agree' });
  assert.deepEqual(ingestPages(opts(root)).pages, []);
  write('pages/subjects/sandbox.md', page('Sandbox', 'The sandbox resets nightly.[^1]\n\n[^1]: sources/b.md'));
  assert.deepEqual(ingestPages(opts(root)).pages, ['knowledge-areas/demo/pages/subjects/sandbox.md']);
});

test('footnotes renumbers changed pages in citation order', () => {
  const { root, write, read } = makeWiki();
  ingestStart(opts(root));
  write('pages/subjects/api.md', page('API', 'Resets.[^3]\n\nLimit.[^1]\n\n[^1]: sources/a.md\n[^3]: sources/b.md'));
  assert.equal(ingestFootnotes(opts(root)).changed.length, 1);
  assert.match(read('pages/subjects/api.md'), /Resets\.\[\^1\][\s\S]*Limit\.\[\^2\][\s\S]*\[\^1\]: sources\/b\.md\n\[\^2\]: sources\/a\.md\n$/);
});

test('renumberFootnotes merges a repeated target, drops an unused one, keeps a missing one', () => {
  const text = 'A.[^x]\nB.[^y]\nC.[^gone]\n\n[^x]: sources/a.md\n[^y]: sources/a.md\n[^z]: sources/b.md\n';
  assert.equal(renumberFootnotes(text), 'A.[^1]\nB.[^1]\nC.[^gone]\n\n[^1]: sources/a.md\n');
});

test('positionalPhrases names a meeting placed by position, and skips footnote lines', () => {
  const text = 'It was skipped at a later meeting.[^1]\nIt passed on 2025-06-25.[^2]\nThe meeting before agreed.\n\n[^1]: sources/a later meeting.md\n';
  assert.deepEqual(positionalPhrases(text), [{ line: 1, phrase: 'a later meeting' }, { line: 3, phrase: 'The meeting before' }]);
});

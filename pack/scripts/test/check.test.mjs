// Tests for the check step.
//   node --test scripts/test/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { checkWiki, knowledgeAreasOf } from '../check.mjs';
import { walk } from '../lib.mjs';

const CHECK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'check.mjs');

// A wiki with one knowledge area, "demo", and the given files under its sources/.
function makeWiki(sources = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'wiki-check-'));
  const area = path.join(root, 'knowledge-areas', 'demo');
  fs.mkdirSync(path.join(area, 'sources'), { recursive: true });
  fs.writeFileSync(path.join(area, 'knowledge-area.json'), '{ "name": "demo", "parent": null }\n');
  // The tests below use times with minutes, so they set that format and do not depend on the shipped default.
  fs.writeFileSync(path.join(root, 'wiki.config.json'), '{ "timestamps": { "format": "YYYY-MM-DD HH:mm" } }\n');
  for (const [name, text] of Object.entries(sources)) fs.writeFileSync(path.join(area, 'sources', name), text);
  return root;
}

// A page with front matter, so a line number counts the lines before the body.
const page = (body) => `---\ntitle: A\nupdated: 2026-03-02 10:05\nsummary: s\n---\n${body}`;
const withPage = (body, sources = { 'notes.md': 'text\n' }) => {
  const root = makeWiki(sources);
  const dir = path.join(root, 'knowledge-areas', 'demo', 'pages', 'concepts');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'a.md'), page(body));
  return root;
};

const codes = (root, opts) => checkWiki({ root, ...opts }).map((f) => f.code);
const ADDED = (...rows) => `# Added sources\n\n| File | Added | Origin |\n|---|---|---|\n${rows.map((r) => `| ${r} |`).join('\n')}\n`;

test('a wiki with no knowledge areas is clean', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'wiki-check-'));
  assert.deepEqual(checkWiki({ root }), []);
});

test('a knowledge area that is not there is refused by name', () => {
  assert.throws(() => knowledgeAreasOf(makeWiki(), 'nope'), /no knowledge area "nope"/);
});

test('a correct placeholder passes', () => {
  const root = makeWiki({ 'a.md': '---\nadded: 2026-03-02 10:05\n---\nCall [removed: phone] or [removed: home address].\n' });
  assert.deepEqual(codes(root), []);
});

test('a placeholder with no kind, a capital or a missing bracket is PLACEHOLDER_BAD', () => {
  for (const bad of ['[removed]', '[removed: Phone]', '[removed: phone', '[removed phone]', '[removed:phone]']) {
    const root = makeWiki({ 'a.md': `---\nadded: 2026-03-02 10:05\n---\nSee ${bad} here.\n` });
    assert.deepEqual(codes(root), ['PLACEHOLDER_BAD'], bad);
  }
});

test('PLACEHOLDER_BAD names the line', () => {
  const root = makeWiki({ 'a.md': 'one\ntwo [removed] three\n' });
  const [f] = checkWiki({ root });
  assert.equal(f.line, 2);
  assert.equal(f.file, 'knowledge-areas/demo/sources/a.md');
});

test('a file that is not Markdown needs a row in ADDED.md', () => {
  const root = makeWiki({ 'data.csv': 'a,b\n', 'ADDED.md': ADDED() });
  assert.deepEqual(codes(root), ['ADDED_ROW_MISSING']);
  const root2 = makeWiki({ 'data.csv': 'a,b\n', 'ADDED.md': ADDED('data.csv | 2026-03-02 10:05 | ') });
  assert.deepEqual(codes(root2), []);
});

test('a Markdown source needs no row', () => {
  assert.deepEqual(codes(makeWiki({ 'a.md': '---\nadded: 2026-03-02 10:05\n---\ntext\n' })), []);
});

test('an added time that does not match the format is TIMESTAMP_BAD, in ADDED.md and in front matter', () => {
  const root = makeWiki({ 'data.csv': 'a,b\n', 'ADDED.md': ADDED('data.csv | 2026-03-02 | ') });
  const [f] = checkWiki({ root });
  assert.equal(f.code, 'TIMESTAMP_BAD');
  assert.equal(f.file, 'knowledge-areas/demo/sources/ADDED.md');
  assert.equal(f.line, 5);
  assert.deepEqual(codes(makeWiki({ 'a.md': '---\nadded: 2026-02-30 10:05\n---\ntext\n' })), ['TIMESTAMP_BAD']);
});

test('a Markdown source with no added time is not flagged here', () => {
  assert.deepEqual(codes(makeWiki({ 'a.md': '---\norigin: x\n---\ntext\n', 'b.md': 'plain\n' })), []);
});

test('the format comes from the wiki config', () => {
  const root = makeWiki({ 'data.csv': 'a,b\n', 'ADDED.md': ADDED('data.csv | 2026-03-02 | ') });
  fs.writeFileSync(path.join(root, 'wiki.config.json'), '{ "timestamps": { "format": "YYYY-MM-DD" } }\n');
  assert.deepEqual(codes(root), []);
});

test('a row for a file that is gone is ADDED_ROW_STALE', () => {
  const root = makeWiki({ 'ADDED.md': ADDED('gone.csv | 2026-03-02 10:05 | ') });
  assert.deepEqual(codes(root), ['ADDED_ROW_STALE']);
});

test('ADDED.md and .gitkeep are not sources', () => {
  const root = makeWiki({ 'ADDED.md': ADDED(), '.gitkeep': '' });
  assert.deepEqual(codes(root), []);
});

test('a binary source is not read for placeholders', () => {
  const root = makeWiki({ 'ADDED.md': ADDED('p.bin | 2026-03-02 10:05 | ') });
  fs.writeFileSync(path.join(root, 'knowledge-areas', 'demo', 'sources', 'p.bin'), Buffer.from('\0[removed]\0'));
  assert.deepEqual(codes(root), []);
});

test('--knowledge-area checks only that area', () => {
  const root = makeWiki({ 'a.md': '[removed]\n' });
  fs.mkdirSync(path.join(root, 'knowledge-areas', 'other', 'sources'), { recursive: true });
  fs.writeFileSync(path.join(root, 'knowledge-areas', 'other', 'knowledge-area.json'), '{}\n');
  fs.writeFileSync(path.join(root, 'knowledge-areas', 'other', 'sources', 'b.md'), '[removed]\n');
  assert.equal(checkWiki({ root, knowledgeArea: 'demo' }).length, 1);
  assert.equal(checkWiki({ root }).length, 2);
});

test('the command exits 1 on a problem and 0 when clean', () => {
  // The command reads the wiki above its scripts/ folder, so it runs from a copy of the scripts in a test wiki.
  const wiki = makeWiki({ 'a.md': '[removed]\n' });
  fs.mkdirSync(path.join(wiki, 'scripts'));
  for (const f of fs.readdirSync(path.dirname(CHECK)).filter((n) => n.endsWith('.mjs'))) {
    fs.copyFileSync(path.join(path.dirname(CHECK), f), path.join(wiki, 'scripts', f));
  }
  const run = () => spawnSync('node', [path.join(wiki, 'scripts', 'check.mjs')], { encoding: 'utf8' });
  const bad = run();
  assert.equal(bad.status, 1, bad.stderr);
  assert.match(bad.stdout, /PLACEHOLDER_BAD {2}knowledge-areas\/demo\/sources\/a\.md:1/);
  fs.writeFileSync(path.join(wiki, 'knowledge-areas', 'demo', 'sources', 'a.md'), 'fine\n');
  const ok = run();
  assert.equal(ok.status, 0, ok.stdout + ok.stderr);
  assert.match(ok.stdout, /check: clean/);
});

test('walk lists files sorted and skips a missing folder', () => {
  const root = makeWiki({ 'b.md': '', 'a.md': '' });
  const found = walk(path.join(root, 'knowledge-areas', 'demo', 'sources')).map((f) => path.basename(f));
  assert.deepEqual(found, ['a.md', 'b.md']);
  assert.deepEqual(walk(path.join(root, 'nope')), []);
});

test('a page with its footnotes defined and cited is clean', () => {
  assert.deepEqual(codes(withPage('A fact.[^1]\n\n[^1]: sources/notes.md\n')), []);
});

test('each FOOTNOTE code', () => {
  const root = withPage([
    'One.[^1] Two.[^2] Three.[^3] Four.[^9]',
    '',
    '[^1]: sources/notes.md',
    '[^1]: sources/notes.md',
    '[^2]: [notes](sources/notes.md) 2026-03-02',
    '[^3]: sources/gone.md',
    '[^4]: sources/notes.md',
    '',
  ].join('\n'));
  assert.deepEqual([...new Set(codes(root))].sort(), ['FOOTNOTE_BROKEN', 'FOOTNOTE_DUP', 'FOOTNOTE_MISSING', 'FOOTNOTE_NOT_PATH', 'FOOTNOTE_UNUSED']);
});

test('a footnote line number counts the front matter', () => {
  const [f] = checkWiki({ root: withPage('Text.[^9]\n') });
  assert.equal(f.code, 'FOOTNOTE_MISSING');
  assert.equal(f.line, 6);
  assert.equal(f.file, 'knowledge-areas/demo/pages/concepts/a.md');
});

test('a footnote example in a code fence is not checked', () => {
  assert.deepEqual(codes(withPage('```\nText.[^9]\n```\n')), []);
});

// Tests for the check step.
//   node --test scripts/test/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { checkWiki, checkMap } from '../check.mjs';

const CHECK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'check.mjs');

// A wiki with one knowledge area, "demo", holding the files given as { 'pages/x.md': text }.
function makeWiki(files = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'wiki-check-'));
  fs.writeFileSync(path.join(root, 'wiki.config.json'), '{ "timestamps": { "format": "YYYY-MM-DD HH:mm" } }');
  const knowledgeArea = path.join(root, 'knowledge-areas', 'demo');
  fs.mkdirSync(knowledgeArea, { recursive: true });
  fs.writeFileSync(path.join(knowledgeArea, 'knowledge-area.json'), '{ "name": "demo", "parent": null }\n');
  for (const [rel, text] of Object.entries(files)) {
    const file = path.join(knowledgeArea, rel);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, text);
  }
  return root;
}

const SOURCE = '---\nadded: 2026-03-02 10:00\n---\nNotes.\n';
const page = (body, fm = 'title: Limits\nupdated: 2026-03-02 10:00\nsummary: What the limits are') => `---\n${fm}\n---\n${body}`;
const codes = (root) => checkWiki({ root }).map((f) => f.code);

test('a clean page and source give no findings', () => {
  const root = makeWiki({
    'sources/notes.md': SOURCE,
    'pages/concepts/limits.md': page('The limit applies per site.[^1]\n\nSee [the guide](../how-to/guide.md).\n\n[^1]: sources/notes.md\n'),
    'pages/how-to/guide.md': page('Steps.\n', 'title: Guide\nupdated: 2026-03-02 11:00\nsummary: How to run it'),
    'index.md': '- [Limits](pages/concepts/limits.md)\n',
  });
  assert.deepEqual(checkWiki({ root }), []);
});

test('footnotes: missing, unused, duplicate, not a path and broken', () => {
  const root = makeWiki({
    'sources/notes.md': SOURCE,
    'pages/concepts/a.md': page([
      'One.[^1] Two.[^2]',
      '',
      '[^1]: sources/notes.md',
      '[^1]: sources/notes.md',
      '[^3]: sources/notes.md',
      '[^4]: [notes](sources/notes.md) 2026-03-02',
      '[^5]: sources/gone.md',
      'Cite.[^4][^5]',
    ].join('\n')),
  });
  assert.deepEqual(codes(root).sort(), [
    'FOOTNOTE_BROKEN', 'FOOTNOTE_DUP', 'FOOTNOTE_MISSING', 'FOOTNOTE_NOT_PATH', 'FOOTNOTE_UNUSED',
    'LINK_BROKEN', // the link inside [^4] is resolved from the page's folder
  ]);
});

test('footnotes: a line number points into the file, front matter counted', () => {
  const root = makeWiki({ 'pages/concepts/a.md': page('Text.[^9]\n') });
  const [f] = checkWiki({ root });
  assert.equal(f.code, 'FOOTNOTE_MISSING');
  assert.equal(f.line, 6);
  assert.equal(f.file, 'knowledge-areas/demo/pages/concepts/a.md');
});

test('placeholders: a bad redaction mark and a template field left in', () => {
  const root = makeWiki({
    'pages/concepts/a.md': page('Call [removed] or [removed: phone].\n\nOwner: <owner name>.\n'),
  });
  assert.deepEqual(codes(root), ['PLACEHOLDER_BAD', 'PLACEHOLDER_LEFT']);
});

test('placeholders: HTML tags, autolinks and code are left alone', () => {
  const root = makeWiki({
    'pages/concepts/a.md': page('Line<br>break <sup>2</sup> and <https://example.com>.\n\nRun `add <file>`.\n\n```\n<example field>\n[removed]\n```\n'),
  });
  assert.deepEqual(codes(root), []);
});

test('front matter: missing, unreadable and missing a field', () => {
  const root = makeWiki({
    'pages/concepts/none.md': 'No front matter.\n',
    'pages/concepts/open.md': '---\ntitle: Open\n',
    'pages/concepts/short.md': '---\ntitle: Short\nupdated: 2026-03-02 10:00\n---\nText.\n',
  });
  assert.deepEqual(codes(root), ['FRONT_MATTER_MISSING', 'FRONT_MATTER_BAD', 'FRONT_MATTER_FIELD']);
});

test('front matter: a template field left in a value', () => {
  const root = makeWiki({
    'pages/concepts/a.md': page('Text.\n', 'title: <concept name>\nupdated: 2026-03-02 10:00\nsummary: A'),
  });
  assert.deepEqual(codes(root), ['PLACEHOLDER_LEFT']);
});

test('links: a relative link that does not resolve, in a page and in the index', () => {
  const root = makeWiki({
    'pages/concepts/a.md': page('See [gone](gone.md), [web](https://example.com) and [top](#top).\n'),
    'index.md': '- [Gone](pages/concepts/gone.md)\n',
  });
  assert.deepEqual(codes(root), ['LINK_BROKEN', 'LINK_BROKEN']);
});

test('timestamps: page and source fields follow the config format', () => {
  const root = makeWiki({
    'sources/notes.md': '---\nadded: 2 March 2026\n---\nNotes.\n',
    'pages/concepts/a.md': page('Text.\n', 'title: A\nupdated: 2026-02-30 10:00\nsummary: A'),
  });
  assert.deepEqual(codes(root), ['TIMESTAMP_BAD', 'TIMESTAMP_BAD']);
});

test('sources: Markdown needs added, other files need an ADDED.md row', () => {
  const root = makeWiki({
    'sources/bare.md': 'No fields.\n',
    'sources/data.csv': 'a,b\n',
    'sources/listed.csv': 'a,b\n',
    'sources/ADDED.md': '# Added sources\n\n| File | Added | Origin |\n|---|---|---|\n| gone.csv | 2026-03-02 10:00 |  |\n| listed.csv | 2026-03-02 10:00 |  |\n',
  });
  assert.deepEqual(codes(root).sort(), ['ADDED_ROW_MISSING', 'ADDED_ROW_STALE', 'FRONT_MATTER_FIELD']);
});

test('--knowledge-area: an unknown knowledgeArea is refused', () => {
  const root = makeWiki();
  assert.throws(() => checkWiki({ root, knowledgeArea: 'other' }), /no knowledge area "other"/);
});

test('cli: prints findings and exits 1, exits 0 when clean', () => {
  const dirty = makeWiki({ 'pages/concepts/a.md': 'No front matter.\n' });
  const copy = (root) => {
    fs.mkdirSync(path.join(root, 'scripts'), { recursive: true });
    for (const f of ['check.mjs', 'lib.mjs', 'add.mjs', 'profile.mjs', 'violations.mjs']) fs.copyFileSync(path.join(path.dirname(CHECK), f), path.join(root, 'scripts', f));
    return path.join(root, 'scripts', 'check.mjs');
  };
  let r = spawnSync('node', [copy(dirty)], { encoding: 'utf8' });
  assert.equal(r.status, 1);
  assert.match(r.stdout, /FRONT_MATTER_MISSING {2}knowledge-areas\/demo\/pages\/concepts\/a\.md:1/);
  const clean = makeWiki();
  r = spawnSync('node', [copy(clean)], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /check: clean/);
});

test('map: a path in AGENTS.md that does not exist, with <knowledge-area> tried for each knowledge area', () => {
  const root = makeWiki({ 'sources/notes.md': SOURCE });
  fs.mkdirSync(path.join(root, 'rules'));
  fs.writeFileSync(path.join(root, 'AGENTS.md'), [
    '- Sources: `knowledge-areas/<knowledge-area>/sources/`. Pages: `knowledge-areas/<knowledge-area>/pages/`.',
    '- Rules: `rules/`, `rules/gone.md`. Profile: `.agents/profile.local.env`. Flag: `--replace`. Name: `index.md`.',
  ].join('\n'));
  const found = checkMap(root);
  assert.deepEqual(found.map((f) => [f.code, f.line, f.message.split(' ')[0]]), [
    ['MAP_STALE', 1, 'knowledge-areas/demo/pages/'],
    ['MAP_STALE', 2, 'rules/gone.md'],
  ]);
  assert.ok(codes(root).includes('MAP_STALE'));
  assert.ok(!checkWiki({ root, knowledgeArea: 'demo' }).some((f) => f.code === 'MAP_STALE'));
});

// ---------- decisions.md ----------

const decisions = (topics, body) => `# Decisions\n\nLead-in.\n\nTopics: ${topics}\n${body}`;
const table = (name, ...dates) => `\n## ${name}\n\n| Date | Decision |\n|---|---|\n${dates.map((d) => `| ${d} | A rule. |`).join('\n')}\n`;
const withCode = (root, code) => checkWiki({ root }).filter((f) => f.code === code);

test('decisions.md: an empty Topics line with no topics is clean', () => {
  assert.deepEqual(checkWiki({ root: makeWiki({ 'decisions.md': decisions('', '') }) }), []);
});

test('decisions.md: a Topics line that matches the headings is clean', () => {
  const text = decisions('[Adding sources](#adding-sources), [Pages](#pages)', table('Adding sources', '2026-03-02') + table('Pages', '2026-03-02', '2026-03-01'));
  assert.deepEqual(checkWiki({ root: makeWiki({ 'decisions.md': text }) }), []);
});

test('decisions.md: no Topics line is refused', () => {
  const [f] = withCode(makeWiki({ 'decisions.md': '# Decisions\n' }), 'DECISIONS_TOPICS');
  assert.match(f.message, /no "Topics:" line/);
});

test('decisions.md: a heading missing from the Topics line is refused at the heading', () => {
  const text = decisions('[Pages](#pages)', table('Pages', '2026-03-02') + table('Adding sources', '2026-03-02'));
  const [f, more] = withCode(makeWiki({ 'decisions.md': text }), 'DECISIONS_TOPICS');
  assert.equal(more, undefined);
  assert.match(f.message, /"Adding sources" is missing.*\(#adding-sources\)/);
  assert.equal(f.line, 13);
});

test('decisions.md: a Topics entry with no heading, or a wrong link, is refused', () => {
  const text = decisions('[Pages](#page), [Gone](#gone)', table('Pages', '2026-03-02'));
  const found = withCode(makeWiki({ 'decisions.md': text }), 'DECISIONS_TOPICS').map((f) => f.message);
  assert.equal(found.length, 2);
  assert.ok(found.some((m) => /"Pages" must be #pages/.test(m)));
  assert.ok(found.some((m) => /"Gone", which has no ## heading/.test(m)));
});

test('decisions.md: a row dated later than the row above it is refused, and each table stands alone', () => {
  const text = decisions('[A](#a), [B](#b)', table('A', '2026-03-01', '2026-03-05') + table('B', '2026-03-09'));
  const found = withCode(makeWiki({ 'decisions.md': text }), 'DECISIONS_ORDER');
  assert.equal(found.length, 1);
  assert.match(found[0].message, /dated 2026-03-05, later than the row above it \(2026-03-01\)/);
});

test('decisions.md: a row that reports a conversation or holds two dates is refused, quoted words pass', () => {
  const body = '\n## A\n\n| Date | Decision |\n|---|---|\n'
    + '| 2026-03-05 | The user confirmed the cut-off. |\n'
    + '| 2026-03-04 | Moved from 2026-02-01 to the new date. |\n'
    + '| 2026-03-03 | Refuse "said" history. `told/` stays. |\n';
  const found = checkWiki({ root: makeWiki({ 'decisions.md': decisions('[A](#a)', body) }) });
  assert.deepEqual(found.map((f) => [f.code, f.line]), [['DIARY_SAID', 11], ['DIARY_DATES', 12]]);
});

test('decisions.md: reaching the row limit is a warning, and check exits 0', () => {
  const root = makeWiki({ 'decisions.md': decisions('[A](#a)', table('A', '2026-03-02', '2026-03-01')) });
  fs.writeFileSync(path.join(root, 'wiki.config.json'), '{ "decisions": { "rowLimit": 2 } }');
  const [f, more] = checkWiki({ root });
  assert.equal(more, undefined);
  assert.equal(f.code, 'DECISIONS_ROWS');
  assert.equal(f.warn, true);
  fs.mkdirSync(path.join(root, 'scripts'));
  for (const s of ['check.mjs', 'lib.mjs', 'add.mjs', 'profile.mjs', 'violations.mjs']) fs.copyFileSync(path.join(path.dirname(CHECK), s), path.join(root, 'scripts', s));
  const r = spawnSync(process.execPath, [path.join(root, 'scripts', 'check.mjs')], { cwd: root, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /warning DECISIONS_ROWS/);
  assert.match(r.stdout, /clean, with warnings/);
});

test('sources: the .gitkeep of an empty folder is not a source', () => {
  assert.deepEqual(checkWiki({ root: makeWiki({ 'sources/.gitkeep': '' }) }), []);
});

test('decisions.md: rows added since the last "decisions trim:" commit warn at decisions.trimAfter', () => {
  const rows = (...dates) => decisions('[A](#a)', table('A', ...dates));
  const root = makeWiki({ 'decisions.md': rows('2026-03-01') });
  fs.writeFileSync(path.join(root, 'wiki.config.json'), '{ "decisions": { "rowLimit": 100, "trimAfter": 2 } }');
  const env = { ...process.env, GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@t', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@t' };
  const git = (...args) => spawnSync('git', args, { cwd: root, env, encoding: 'utf8' });
  const file = path.join(root, 'knowledge-areas', 'demo', 'decisions.md');
  git('init', '-q', '-b', 'main');
  git('add', '-A');
  git('commit', '-q', '-m', 'start');
  fs.writeFileSync(file, rows('2026-03-03', '2026-03-02', '2026-03-01'));
  const [f] = withCode(root, 'DECISIONS_TRIM');
  assert.equal(f.warn, true);
  assert.match(f.message, /^2 rows added since \d{4}-\d{2}-\d{2}, at or past decisions\.trimAfter \(2\)/);
  git('commit', '-q', '-am', 'decisions trim: merged rows');
  assert.deepEqual(withCode(root, 'DECISIONS_TRIM'), [], 'a trim commit resets the count');
});

test('decisions.md: outside git there is no trim count', () => {
  const root = makeWiki({ 'decisions.md': decisions('[A](#a)', table('A', '2026-03-02', '2026-03-01')) });
  fs.writeFileSync(path.join(root, 'wiki.config.json'), '{ "decisions": { "rowLimit": 100, "trimAfter": 1 } }');
  assert.deepEqual(withCode(root, 'DECISIONS_TRIM'), []);
});

test('held: reaching sources.heldWarnAt is a warning, and HELD.md is not counted', () => {
  const files = { 'held/HELD.md': '- a.md: a key\n' };
  for (const n of ['a', 'b', 'c', 'd']) files[`held/${n}.md`] = 'x\n';
  let root = makeWiki(files);
  assert.deepEqual(codes(root), []);
  root = makeWiki({ ...files, 'held/e.md': 'x\n' });
  const f = checkWiki({ root });
  assert.equal(f.length, 1);
  assert.equal(f[0].code, 'HELD_GROWING');
  assert.equal(f[0].warn, true);
  assert.equal(f[0].file, 'knowledge-areas/demo/held/HELD.md');
});

// ---------- rule IDs ----------

test('rule ids: a bad ID or one used twice across AGENTS.md and rules/ is refused', async () => {
  const { checkRuleIds } = await import('../check.mjs');
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'rule-ids-'));
  fs.mkdirSync(path.join(root, 'rules'));
  fs.writeFileSync(path.join(root, 'AGENTS.md'), '- Ask once. {#ONE_QUESTION}\n- Bad. {#bad-id}\n');
  fs.writeFileSync(path.join(root, 'rules/writing-rules.md'), '- Again. {#ONE_QUESTION}\n- Fine. {#SHORT_SENTENCES}\n');
  assert.deepEqual(checkRuleIds(root).map((f) => [f.code, f.file, f.line]), [
    ['RULE_ID_BAD', 'AGENTS.md', 2],
    ['RULE_ID_DUP', 'rules/writing-rules.md', 1],
  ]);
});

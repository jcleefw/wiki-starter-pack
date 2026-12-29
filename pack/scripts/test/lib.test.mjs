// Tests for the config and front matter helpers.
//   node --test scripts/test/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { loadConfig, formatProblems, parseFrontMatter, knowledgeAreaDir, formatTimestamp, parseTimestamp, isTimestamp, parseFootnotes, isPathTarget } from '../lib.mjs';

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'lib-'));

test('a missing config gives the defaults', () => {
  const c = loadConfig(tmp());
  assert.equal(c.timestamps.format, 'YYYY-MM-DD HH:mm');
  assert.equal(c.subjectKind, 'subject');
});

test('a config overrides one key and keeps the other default', () => {
  const root = tmp();
  fs.writeFileSync(path.join(root, 'wiki.config.json'), JSON.stringify({ subjectKind: 'customer' }));
  const c = loadConfig(root);
  assert.equal(c.subjectKind, 'customer');
  assert.equal(c.timestamps.format, 'YYYY-MM-DD HH:mm');
});

test('a broken config names the problem', () => {
  const root = tmp();
  fs.writeFileSync(path.join(root, 'wiki.config.json'), '{ nope');
  assert.throws(() => loadConfig(root), /not valid JSON/);
  fs.writeFileSync(path.join(root, 'wiki.config.json'), JSON.stringify({ timestamps: { format: 'YYYY-MM hh:mm' } }));
  assert.throws(() => loadConfig(root), /needs DD.*unknown letters "h"/);
});

test('the redaction host lists default to empty and must hold host names', () => {
  const root = tmp();
  assert.deepEqual(loadConfig(root).redaction, { workEmailDomains: [], internalHosts: [] });
  fs.writeFileSync(path.join(root, 'wiki.config.json'), JSON.stringify({ redaction: { internalHosts: ['wiki.example.com'] } }));
  assert.deepEqual(loadConfig(root).redaction, { workEmailDomains: [], internalHosts: ['wiki.example.com'] });
  fs.writeFileSync(path.join(root, 'wiki.config.json'), JSON.stringify({ redaction: { internalHosts: ['github.com/example-org'] } }));
  assert.deepEqual(loadConfig(root).redaction.internalHosts, ['github.com/example-org']);
  fs.writeFileSync(path.join(root, 'wiki.config.json'), JSON.stringify({ redaction: { workEmailDomains: ['example.com/x'], internalHosts: ['github.com/'] } }));
  assert.throws(() => loadConfig(root), /workEmailDomains: "example\.com\/x" is not a host name.*internalHosts: "github\.com\/" is not a host/);
  fs.writeFileSync(path.join(root, 'wiki.config.json'), JSON.stringify({ redaction: { workEmailDomains: 'example.com', internalHosts: ['https://wiki.example.com/'] } }));
  assert.throws(() => loadConfig(root), /workEmailDomains must be a list.*"https:\/\/wiki\.example\.com\/" is not a host such as/);
});

test('a format must name the full date', () => {
  assert.deepEqual(formatProblems('YYYY-MM-DD HH:mm'), []);
  assert.deepEqual(formatProblems('YYYY-MM'), ['needs DD']);
});

test('front matter reads scalars and lists, and a file without it has none', () => {
  const r = parseFrontMatter('---\ntitle: A page\ntags: [a, b]\nowners:\n  - x\n---\nBody\n');
  assert.deepEqual(r.data, { title: 'A page', tags: ['a', 'b'], owners: ['x'] });
  assert.equal(r.body, 'Body\n');
  assert.equal(parseFrontMatter('Body only').data, null);
  assert.match(parseFrontMatter('---\ntitle: x\n').error, /not closed/);
});

test('knowledgeAreaDir refuses a bad name and a missing area', () => {
  assert.throws(() => knowledgeAreaDir(tmp(), 'Bad Name'), /lower case/);
  assert.throws(() => knowledgeAreaDir(tmp(), 'ghost'), /no knowledge area "ghost"/);
});

test('formatTimestamp: writes a moment in a format and a time zone', () => {
  const d = new Date(Date.UTC(2026, 2, 2, 23, 5, 9));
  assert.equal(formatTimestamp(d, 'YYYY-MM-DD HH:mm', 'UTC'), '2026-03-02 23:05');
  assert.equal(formatTimestamp(d, 'YYYY-MM-DD HH:mm:ss', 'Asia/Singapore'), '2026-03-03 07:05:09');
});

test('parseTimestamp reads a time written in the format', () => {
  assert.deepEqual(parseTimestamp('2026-03-02 10:05', 'YYYY-MM-DD HH:mm'), { year: 2026, month: 3, day: 2, hour: 10, minute: 5, second: 0 });
  assert.deepEqual(parseTimestamp('02/03/2026', 'DD/MM/YYYY'), { year: 2026, month: 3, day: 2, hour: 0, minute: 0, second: 0 });
});

test('parseTimestamp refuses a different shape or a date that does not exist', () => {
  for (const bad of ['2026-03-02', '2026-3-2 10:05', '2026-02-30 10:05', '2026-03-02 24:00', '2026-03-02 10:60', ' 2026-03-02 10:05', '']) {
    assert.equal(parseTimestamp(bad, 'YYYY-MM-DD HH:mm'), null, bad);
  }
  assert.equal(isTimestamp('2028-02-29 00:00', 'YYYY-MM-DD HH:mm'), true);
  assert.equal(isTimestamp('2027-02-29 00:00', 'YYYY-MM-DD HH:mm'), false);
});

test('parseTimestamp reads what formatTimestamp writes', () => {
  const fmt = 'YYYY.MM.DD HH:mm:ss';
  const text = formatTimestamp(new Date(Date.UTC(2026, 11, 29, 7, 8, 9)), fmt);
  assert.deepEqual(parseTimestamp(text, fmt), { year: 2026, month: 12, day: 29, hour: 7, minute: 8, second: 9 });
});

test('parseFootnotes finds references and definitions with line numbers', () => {
  const { refs, defs } = parseFootnotes('A fact.[^1] Another.[^a][^1]\n\n[^1]: sources/notes.md\n[^a]: sources/b.md  \n', 10);
  assert.deepEqual(refs, [{ label: '1', line: 10 }, { label: 'a', line: 10 }, { label: '1', line: 10 }]);
  assert.deepEqual(defs, [{ label: '1', target: 'sources/notes.md', line: 12 }, { label: 'a', target: 'sources/b.md', line: 13 }]);
});

test('parseFootnotes skips a footnote inside a code fence', () => {
  const { refs, defs } = parseFootnotes('```\nExample.[^1]\n[^1]: sources/a.md\n```\nReal.[^2]\n');
  assert.deepEqual(refs, [{ label: '2', line: 5 }]);
  assert.deepEqual(defs, []);
});

test('isPathTarget accepts one relative source path and nothing else', () => {
  assert.equal(isPathTarget('sources/meeting-notes-2026-03-02.md'), true);
  for (const bad of ['../other/sources/a.md', 'sources/a.md, 2026-03-02', '[notes](sources/a.md)', 'https://example.com/a.md', '/abs/sources/a.md', 'sources/notes', '']) {
    assert.equal(isPathTarget(bad), false, bad);
  }
});

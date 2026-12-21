// Tests for the shared helpers: timestamps, front matter and footnotes.
//   node --test scripts/test/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  formatTimestamp, parseTimestamp, isTimestamp, formatProblems,
  parseFrontMatter, parseFootnotes, isPathTarget,
} from '../lib.mjs';

const MOMENT = new Date(Date.UTC(2026, 2, 2, 23, 5, 9)); // 2026-03-02 23:05:09 UTC

test('timestamps: written in the given format, UTC by default', () => {
  assert.equal(formatTimestamp(MOMENT, 'YYYY-MM-DD HH:mm'), '2026-03-02 23:05');
  assert.equal(formatTimestamp(MOMENT, 'DD/MM/YYYY'), '02/03/2026');
  assert.equal(formatTimestamp(MOMENT, 'YYYY-MM-DDTHH:mm:ss'), '2026-03-02T23:05:09');
});

test('timestamps: written in the time zone asked for', () => {
  assert.equal(formatTimestamp(MOMENT, 'YYYY-MM-DD HH:mm', 'Australia/Melbourne'), '2026-03-03 10:05');
  assert.equal(formatTimestamp(MOMENT, 'YYYY-MM-DD HH:mm', 'America/New_York'), '2026-03-02 18:05');
});

test('timestamps: midnight is 00, not 24', () => {
  const midnight = new Date(Date.UTC(2026, 0, 1, 0, 0));
  assert.equal(formatTimestamp(midnight, 'HH:mm'), '00:00');
});

test('timestamps: read back in the same format', () => {
  assert.deepEqual(parseTimestamp('2026-03-02 23:05', 'YYYY-MM-DD HH:mm'),
    { year: 2026, month: 3, day: 2, hour: 23, minute: 5, second: 0 });
  assert.deepEqual(parseTimestamp('02/03/2026', 'DD/MM/YYYY'),
    { year: 2026, month: 3, day: 2, hour: 0, minute: 0, second: 0 });
});

test('timestamps: another format, a missing part or extra text does not match', () => {
  const f = 'YYYY-MM-DD HH:mm';
  assert.equal(isTimestamp('2026-03-02', f), false);
  assert.equal(isTimestamp('02/03/2026 23:05', f), false);
  assert.equal(isTimestamp('2026-03-02 23:05 UTC', f), false);
  assert.equal(isTimestamp('2026-03-02 23:05', f), true);
});

test('timestamps: a date or time that does not exist is refused', () => {
  const f = 'YYYY-MM-DD HH:mm';
  assert.equal(isTimestamp('2026-02-30 10:00', f), false);
  assert.equal(isTimestamp('2026-13-01 10:00', f), false);
  assert.equal(isTimestamp('2026-03-02 24:00', f), false);
  assert.equal(isTimestamp('2026-03-02 10:60', f), false);
  assert.equal(isTimestamp('2028-02-29 10:00', f), true);
});

test('timestamps: a format must name the full date and use known tokens only', () => {
  assert.deepEqual(formatProblems('YYYY-MM-DD HH:mm'), []);
  assert.deepEqual(formatProblems('DD.MM.YYYY'), []);
  assert.deepEqual(formatProblems('YYYY-MM'), ['needs DD']);
  assert.equal(formatProblems('YYYY-MM-DD hh:mm').length, 1);
});

test('front matter: keys, quoted values, inline and block lists', () => {
  const text = '---\ntitle: "A: b"\ndraft: false\ntags: [one, two]\nsources:\n  - sources/a.md\n  - sources/b.md\n---\nBody\n';
  const { data, body, bodyStartLine } = parseFrontMatter(text);
  assert.deepEqual(data, { title: 'A: b', draft: false, tags: ['one', 'two'], sources: ['sources/a.md', 'sources/b.md'] });
  assert.equal(body, 'Body\n');
  assert.equal(bodyStartLine, 9);
});

test('front matter: none, unclosed, or unreadable', () => {
  assert.equal(parseFrontMatter('# Title\n').data, null);
  assert.match(parseFrontMatter('---\ntitle: x\n').error, /not closed/);
  assert.match(parseFrontMatter('---\n- orphan\n---\n').error, /without a key/);
  assert.match(parseFrontMatter('---\nnot yaml here\n---\n').error, /cannot read/);
});

test('footnotes: references and definitions with line numbers', () => {
  const text = 'The limit applies per site.[^1]\nIt resets daily.[^1][^b]\n\n[^1]: sources/notes.md\n[^b]: sources/spec.md\n';
  const { refs, defs } = parseFootnotes(text, 10);
  assert.deepEqual(refs, [{ label: '1', line: 10 }, { label: '1', line: 11 }, { label: 'b', line: 11 }]);
  assert.deepEqual(defs, [
    { label: '1', target: 'sources/notes.md', line: 13 },
    { label: 'b', target: 'sources/spec.md', line: 14 },
  ]);
});

test('footnotes: examples inside a code fence are skipped', () => {
  const text = 'Fact.[^1]\n\n```\nExample.[^2]\n[^2]: sources/x.md\n```\n\n[^1]: sources/a.md\n';
  const { refs, defs } = parseFootnotes(text);
  assert.deepEqual(refs.map((r) => r.label), ['1']);
  assert.deepEqual(defs.map((d) => d.label), ['1']);
});

test('footnotes: a target is one relative path and nothing else', () => {
  assert.equal(isPathTarget('sources/meeting-notes-2026-03-02.md'), true);
  assert.equal(isPathTarget('../other-knowledge-area/sources/a.md'), false);
  assert.equal(isPathTarget('sources/a.md, 2026-03-02'), false);
  assert.equal(isPathTarget('[notes](sources/a.md)'), false);
  assert.equal(isPathTarget('https://example.com/a.md'), false);
  assert.equal(isPathTarget('/abs/sources/a.md'), false);
  assert.equal(isPathTarget('sources/notes'), false);
  assert.equal(isPathTarget(''), false);
});

// Tests for the config and front matter helpers.
//   node --test scripts/test/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { loadConfig, formatProblems, parseFrontMatter, knowledgeAreaDir, formatTimestamp } from '../lib.mjs';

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

test('publicContacts must be a list of email addresses', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'wiki-lib-'));
  fs.writeFileSync(path.join(root, 'wiki.config.json'), JSON.stringify({ redaction: { publicContacts: ['support@vendor.example'] } }));
  assert.deepEqual(loadConfig(root).redaction.publicContacts, ['support@vendor.example']);
  fs.writeFileSync(path.join(root, 'wiki.config.json'), JSON.stringify({ redaction: { publicContacts: ['vendor.example'] } }));
  assert.throws(() => loadConfig(root), /publicContacts: "vendor\.example" is not an email address/);
});

test('the redaction host lists default to empty and must hold host names', () => {
  const root = tmp();
  assert.deepEqual(loadConfig(root).redaction, { workEmailDomains: [], internalHosts: [], publicContacts: [] });
  fs.writeFileSync(path.join(root, 'wiki.config.json'), JSON.stringify({ redaction: { internalHosts: ['wiki.example.com'] } }));
  assert.deepEqual(loadConfig(root).redaction, { workEmailDomains: [], internalHosts: ['wiki.example.com'], publicContacts: [] });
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

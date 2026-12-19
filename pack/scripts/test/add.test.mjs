// Tests for the add step: the redaction patterns, start and the commit-or-hold gate.
//   node --test scripts/test/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { redact, addStart, addFinish } from '../add.mjs';

const NOW = new Date(Date.UTC(2026, 2, 2, 23, 5));

function git(cwd, ...args) {
  const r = spawnSync('git', args, { cwd, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  return r.stdout;
}

// A wiki with one scope, "demo", in a fresh git repo, and a folder outside it for new files.
function makeWiki() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'wiki-add-'));
  fs.writeFileSync(path.join(root, 'wiki.config.json'), '{ "timestamps": { "format": "YYYY-MM-DD HH:mm" } }');
  fs.writeFileSync(path.join(root, '.gitignore'), 'scopes/*/held/\n');
  fs.mkdirSync(path.join(root, 'scopes', 'demo'), { recursive: true });
  fs.writeFileSync(path.join(root, 'scopes', 'demo', 'scope.json'), '{ "name": "demo", "parent": null }\n');
  git(root, 'init', '-q');
  git(root, 'config', 'user.email', 'test@example.invalid');
  git(root, 'config', 'user.name', 'Test');
  git(root, 'add', '.');
  git(root, 'commit', '-q', '-m', 'seed');
  const inbox = fs.mkdtempSync(path.join(os.tmpdir(), 'wiki-inbox-'));
  const write = (name, text) => { const f = path.join(inbox, name); fs.writeFileSync(f, text); return f; };
  return { root, write };
}

test('redact: known formats become placeholders', () => {
  const text = [
    'Mail ops@example.com or call +61 3 9000 1234.',
    'api_key: abcd1234efgh5678',
    'Clone https://bot:hunter22@git.example.com/repo.git',
    'Key AKIAABCDEFGHIJKLMNOP and ghp_abcdefghijklmnopqrstuvwx.',
    'Bearer eyJhbGciOiJIUzI1.eyJzdWIiOiIxMjM0.SflKxwRJSMeKKF2QT4',
  ].join('\n');
  const { text: out, hits } = redact(text);
  assert.equal(out, [
    'Mail [removed: email] or call [removed: phone].',
    'api_key: [removed: secret]',
    'Clone https://bot:[removed: password]@git.example.com/repo.git',
    'Key [removed: key] and [removed: key].',
    'Bearer [removed: token]',
  ].join('\n'));
  assert.deepEqual(hits.map((h) => `${h.line} ${h.kind}`).sort(), [
    '1 email', '1 phone', '2 secret', '3 password', '4 key', '4 key', '5 token',
  ]);
});

test('redact: a private key block becomes one placeholder', () => {
  const text = 'before\n-----BEGIN RSA PRIVATE KEY-----\nMIIE\nabcd\n-----END RSA PRIVATE KEY-----\nafter';
  assert.equal(redact(text).text, 'before\n[removed: private key]\nafter');
});

test('redact: dates, plain numbers and placeholders are left alone', () => {
  const text = 'On 2026-03-02 the limit was 5000 per site. Ticket 12345. [removed: email]';
  assert.deepEqual(redact(text), { text, hits: [] });
});

test('start: copies into the scope, adds front matter, redacts, commits nothing', () => {
  const { root, write } = makeWiki();
  const file = write('notes.md', '# Notes\n\nAsk ops@example.com.\n');
  const r = addStart({ root, file, scope: 'demo', origin: 'team drive', now: NOW, timeZone: 'UTC' });
  assert.equal(r.path, 'scopes/demo/sources/notes.md');
  assert.equal(fs.readFileSync(path.join(root, r.path), 'utf8'),
    '---\nadded: "2026-03-02 23:05"\norigin: team drive\n---\n# Notes\n\nAsk [removed: email].\n');
  assert.deepEqual(r.hits, [{ kind: 'email', line: 7 }]);
  assert.equal(git(root, 'log', '--oneline').trim().split('\n').length, 1);
});

test('start: existing front matter is kept, and only missing keys are added', () => {
  const { root, write } = makeWiki();
  const file = write('spec.md', '---\ntitle: Spec\norigin: wiki export\n---\nBody\n');
  addStart({ root, file, scope: 'demo', origin: 'ignored', now: NOW, timeZone: 'UTC' });
  assert.equal(fs.readFileSync(path.join(root, 'scopes/demo/sources/spec.md'), 'utf8'),
    '---\nadded: "2026-03-02 23:05"\ntitle: Spec\norigin: wiki export\n---\nBody\n');
});

test('start: refuses a missing scope, a bad scope name, a non-Markdown file and an overwrite', () => {
  const { root, write } = makeWiki();
  const md = write('a.md', 'x\n');
  assert.throws(() => addStart({ root, file: md, scope: 'nope' }), /no scope "nope"/);
  assert.throws(() => addStart({ root, file: md, scope: '../demo' }), /lower case letters/);
  assert.throws(() => addStart({ root, file: write('a.pdf', 'x'), scope: 'demo' }), /Markdown files only/);
  addStart({ root, file: md, scope: 'demo', now: NOW });
  assert.throws(() => addStart({ root, file: md, scope: 'demo' }), /exists: pass --replace/);
  assert.doesNotThrow(() => addStart({ root, file: md, scope: 'demo', replace: true, now: NOW }));
});

test('finish clean: commits the source alone', () => {
  const { root, write } = makeWiki();
  const { path: rel } = addStart({ root, file: write('notes.md', 'Fact.\n'), scope: 'demo', now: NOW });
  fs.writeFileSync(path.join(root, 'other.md'), 'not part of the add\n');
  assert.deepEqual(addFinish({ root, source: rel, verdict: 'clean' }), { committed: rel });
  assert.deepEqual(git(root, 'show', '--name-only', '--format=%s', 'HEAD').trim().split('\n').filter(Boolean),
    [`add: ${rel}`, rel]);
  assert.match(git(root, 'status', '--short'), /\?\? other\.md/);
});

test('finish clean: refuses a source with a pattern left or no added date', () => {
  const { root, write } = makeWiki();
  const { path: rel } = addStart({ root, file: write('notes.md', 'Fact.\n'), scope: 'demo', now: NOW });
  fs.appendFileSync(path.join(root, rel), 'Write to someone@example.com\n');
  assert.throws(() => addFinish({ root, source: rel, verdict: 'clean' }), /still has email on line/);
  fs.writeFileSync(path.join(root, rel), 'No front matter.\n');
  assert.throws(() => addFinish({ root, source: rel, verdict: 'clean' }), /no "added"/);
});

test('finish hold: moves the source where git cannot see it, with the reason', () => {
  const { root, write } = makeWiki();
  const { path: rel } = addStart({ root, file: write('notes.md', 'Fact.\n'), scope: 'demo', now: NOW });
  assert.throws(() => addFinish({ root, source: rel, verdict: 'hold' }), /needs --reason/);
  const r = addFinish({ root, source: rel, verdict: 'hold', reason: 'names a person in a private matter' });
  assert.equal(r.held, 'scopes/demo/held/notes.md');
  assert.equal(fs.existsSync(path.join(root, rel)), false);
  assert.match(fs.readFileSync(path.join(root, 'scopes/demo/held/HELD.md'), 'utf8'), /notes\.md: names a person/);
  assert.equal(git(root, 'status', '--short').trim(), '');
});

test('finish: refuses a path outside a scope\'s sources and an unknown verdict', () => {
  const { root } = makeWiki();
  assert.throws(() => addFinish({ root, source: 'README.md', verdict: 'clean' }), /scopes\/<scope>\/sources/);
  assert.throws(() => addFinish({ root, source: 'scopes/demo/sources/x.md', verdict: 'clean' }), /no file/);
  fs.mkdirSync(path.join(root, 'scopes/demo/sources'), { recursive: true });
  fs.writeFileSync(path.join(root, 'scopes/demo/sources/x.md'), 'x\n');
  assert.throws(() => addFinish({ root, source: 'scopes/demo/sources/x.md', verdict: 'maybe' }), /clean or hold/);
});

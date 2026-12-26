// Tests for the add step: the redaction patterns, start and the commit-or-hold gate.
//   node --test scripts/test/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { redact, redactionSettings, addStart, addFinish, readAdded } from '../add.mjs';

const NOW = new Date(Date.UTC(2026, 2, 2, 23, 5));

function git(cwd, ...args) {
  const r = spawnSync('git', args, { cwd, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  return r.stdout;
}

// A wiki with one knowledge area, "demo", in a fresh git repo, and a folder outside it for new files.
function makeWiki() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'wiki-add-'));
  fs.writeFileSync(path.join(root, 'wiki.config.json'), '{ "timestamps": { "format": "YYYY-MM-DD HH:mm" } }');
  fs.writeFileSync(path.join(root, '.gitignore'), 'knowledge-areas/*/held/\n');
  fs.mkdirSync(path.join(root, 'knowledge-areas', 'demo'), { recursive: true });
  fs.writeFileSync(path.join(root, 'knowledge-areas', 'demo', 'knowledge-area.json'), '{ "name": "demo", "parent": null }\n');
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

test('redact: a secret placeholder is not matched again', () => {
  const text = 'password: [removed: secret]\napi_key = "[removed: secret]"';
  assert.deepEqual(redact(text), { text, hits: [] });
});

test('redact: dates, plain numbers and placeholders are left alone', () => {
  const text = 'On 2026-03-02 the limit was 5000 per site. Ticket 12345. [removed: email]';
  assert.deepEqual(redact(text), { text, hits: [] });
});

test('start: copies into the knowledge area, adds front matter, redacts, commits nothing', () => {
  const { root, write } = makeWiki();
  const file = write('notes.md', '# Notes\n\nAsk ops@example.com.\n');
  const r = addStart({ root, file, knowledgeArea: 'demo', origin: 'team drive', now: NOW, timeZone: 'UTC' });
  assert.equal(r.path, 'knowledge-areas/demo/sources/notes.md');
  assert.equal(fs.readFileSync(path.join(root, r.path), 'utf8'),
    '---\nadded: "2026-03-02 23:05"\norigin: team drive\n---\n# Notes\n\nAsk [removed: email].\n');
  assert.deepEqual(r.hits, [{ kind: 'email', line: 7 }]);
  assert.equal(git(root, 'log', '--oneline').trim().split('\n').length, 1);
});

test('start: existing front matter is kept, and only missing keys are added', () => {
  const { root, write } = makeWiki();
  const file = write('spec.md', '---\ntitle: Spec\norigin: wiki export\n---\nBody\n');
  addStart({ root, file, knowledgeArea: 'demo', origin: 'ignored', now: NOW, timeZone: 'UTC' });
  assert.equal(fs.readFileSync(path.join(root, 'knowledge-areas/demo/sources/spec.md'), 'utf8'),
    '---\nadded: "2026-03-02 23:05"\ntitle: Spec\norigin: wiki export\n---\nBody\n');
});

test('start: refuses a missing knowledgeArea, a bad knowledge area name and a binary file', () => {
  const { root, write } = makeWiki();
  const md = write('a.md', 'x\n');
  assert.throws(() => addStart({ root, file: md, knowledgeArea: 'nope' }), /no knowledge area "nope"/);
  assert.throws(() => addStart({ root, file: md, knowledgeArea: '../demo' }), /lower case letters/);
  assert.throws(() => addStart({ root, file: write('a.pdf', '%PDF-1.7\u0000\u0001'), knowledgeArea: 'demo' }), /binary files are not supported yet/);
});

test('start: a name already in sources needs --replace or --name', () => {
  const { root, write } = makeWiki();
  const md = write('notes.md', 'first\n');
  addStart({ root, file: md, knowledgeArea: 'demo', now: NOW });
  assert.throws(() => addStart({ root, file: md, knowledgeArea: 'demo' }), /exists: pass --replace for a new version of it, or --name <new name> for a different file/);
  addStart({ root, file: write('notes.md', 'second\n'), knowledgeArea: 'demo', replace: true, now: NOW });
  assert.match(fs.readFileSync(path.join(root, 'knowledge-areas/demo/sources/notes.md'), 'utf8'), /second/);
  const r = addStart({ root, file: write('notes.md', 'third\n'), knowledgeArea: 'demo', name: 'notes-2026-03-02.md', now: NOW });
  assert.equal(r.path, 'knowledge-areas/demo/sources/notes-2026-03-02.md');
  assert.match(fs.readFileSync(path.join(root, 'knowledge-areas/demo/sources/notes.md'), 'utf8'), /second/);
});

test('start: --name must be a plain file name, and not both options at once', () => {
  const { root, write } = makeWiki();
  const md = write('a.md', 'x\n');
  assert.throws(() => addStart({ root, file: md, knowledgeArea: 'demo', name: '../b.md' }), /not a plain file name/);
  assert.throws(() => addStart({ root, file: md, knowledgeArea: 'demo', name: '.hidden' }), /not a plain file name/);
  assert.throws(() => addStart({ root, file: md, knowledgeArea: 'demo', name: 'ADDED.md' }), /another --name/);
  assert.throws(() => addStart({ root, file: md, knowledgeArea: 'demo', name: 'b.md', replace: true }), /not both/);
});

test('start: another text format keeps its text and gets a row in ADDED.md', () => {
  const { root, write } = makeWiki();
  const r = addStart({ root, file: write('usage.csv', 'site,owner\nnorth,ops@example.com\n'), knowledgeArea: 'demo', origin: 'a | b', now: NOW, timeZone: 'UTC' });
  assert.equal(r.path, 'knowledge-areas/demo/sources/usage.csv');
  assert.equal(r.added, 'knowledge-areas/demo/sources/ADDED.md');
  assert.equal(fs.readFileSync(path.join(root, r.path), 'utf8'), 'site,owner\nnorth,[removed: email]\n');
  assert.deepEqual(r.hits, [{ kind: 'email', line: 2 }]);
  const sources = path.join(root, 'knowledge-areas/demo/sources');
  assert.deepEqual(readAdded(sources), [{ file: 'usage.csv', added: '2026-03-02 23:05', origin: 'a | b' }]);
  addStart({ root, file: write('usage.csv', 'site\n'), knowledgeArea: 'demo', replace: true, now: new Date(Date.UTC(2026, 3, 1)), timeZone: 'UTC' });
  addStart({ root, file: write('app.log', 'ok\n'), knowledgeArea: 'demo', now: NOW, timeZone: 'UTC' });
  assert.deepEqual(readAdded(sources).map((x) => `${x.file} ${x.added}`), ['app.log 2026-03-02 23:05', 'usage.csv 2026-04-01 00:00']);
});

test('finish clean: commits the source alone', () => {
  const { root, write } = makeWiki();
  const { path: rel } = addStart({ root, file: write('notes.md', 'Fact.\n'), knowledgeArea: 'demo', now: NOW });
  fs.writeFileSync(path.join(root, 'other.md'), 'not part of the add\n');
  assert.deepEqual(addFinish({ root, source: rel, verdict: 'clean' }), { committed: rel });
  assert.deepEqual(git(root, 'show', '--name-only', '--format=%s', 'HEAD').trim().split('\n').filter(Boolean),
    [`add: ${rel}`, rel]);
  assert.match(git(root, 'status', '--short'), /\?\? other\.md/);
});

test('finish clean: refuses a source with a pattern left or no added date', () => {
  const { root, write } = makeWiki();
  const { path: rel } = addStart({ root, file: write('notes.md', 'Fact.\n'), knowledgeArea: 'demo', now: NOW });
  fs.appendFileSync(path.join(root, rel), 'Write to someone@example.com\n');
  assert.throws(() => addFinish({ root, source: rel, verdict: 'clean' }), /still has email on line/);
  fs.writeFileSync(path.join(root, rel), 'No front matter.\n');
  assert.throws(() => addFinish({ root, source: rel, verdict: 'clean' }), /no "added"/);
});

test('finish hold: moves the source where git cannot see it, with the reason', () => {
  const { root, write } = makeWiki();
  const { path: rel } = addStart({ root, file: write('notes.md', 'Fact.\n'), knowledgeArea: 'demo', now: NOW });
  assert.throws(() => addFinish({ root, source: rel, verdict: 'hold' }), /needs --reason/);
  const r = addFinish({ root, source: rel, verdict: 'hold', reason: 'names a person in a private matter' });
  assert.equal(r.held, 'knowledge-areas/demo/held/notes.md');
  assert.equal(fs.existsSync(path.join(root, rel)), false);
  assert.match(fs.readFileSync(path.join(root, 'knowledge-areas/demo/held/HELD.md'), 'utf8'), /notes\.md: names a person/);
  assert.equal(git(root, 'status', '--short').trim(), '');
});

test('finish: refuses a path outside a knowledge area\'s sources and an unknown verdict', () => {
  const { root } = makeWiki();
  assert.throws(() => addFinish({ root, source: 'README.md', verdict: 'clean' }), /knowledge-areas\/<knowledge-area>\/sources/);
  assert.throws(() => addFinish({ root, source: 'knowledge-areas/demo/sources/ADDED.md', verdict: 'clean' }), /knowledge-areas\/<knowledge-area>\/sources/);
  assert.throws(() => addFinish({ root, source: 'knowledge-areas/demo/sources/x.md', verdict: 'clean' }), /no file/);
  fs.mkdirSync(path.join(root, 'knowledge-areas/demo/sources'), { recursive: true });
  fs.writeFileSync(path.join(root, 'knowledge-areas/demo/sources/x.md'), 'x\n');
  assert.throws(() => addFinish({ root, source: 'knowledge-areas/demo/sources/x.md', verdict: 'maybe' }), /clean or hold/);
});

test('finish clean: another text format is committed with ADDED.md, and needs its row', () => {
  const { root, write } = makeWiki();
  const { path: rel } = addStart({ root, file: write('usage.csv', 'site\n'), knowledgeArea: 'demo', now: NOW });
  addFinish({ root, source: rel, verdict: 'clean' });
  assert.deepEqual(git(root, 'show', '--name-only', '--format=', 'HEAD').trim().split('\n').sort(),
    ['knowledge-areas/demo/sources/ADDED.md', rel]);
  fs.writeFileSync(path.join(root, 'knowledge-areas/demo/sources/other.json'), '{}\n');
  assert.throws(() => addFinish({ root, source: 'knowledge-areas/demo/sources/other.json', verdict: 'clean' }), /no row for other\.json/);
});

test('finish hold: another text format leaves ADDED.md with no row for it', () => {
  const { root, write } = makeWiki();
  const { path: rel } = addStart({ root, file: write('usage.csv', 'site\n'), knowledgeArea: 'demo', now: NOW });
  addStart({ root, file: write('app.log', 'ok\n'), knowledgeArea: 'demo', now: NOW });
  addFinish({ root, source: rel, verdict: 'hold', reason: 'unsure' });
  assert.deepEqual(readAdded(path.join(root, 'knowledge-areas/demo/sources')).map((x) => x.file), ['app.log']);
});

test('redact: a role mailbox such as support@ stays, a personal address goes', () => {
  const { text, hits } = redact('Write to support@example.com or info@example.com.\nPriya is priya.r@example.com.');
  assert.match(text, /support@example\.com/);
  assert.match(text, /info@example\.com/);
  assert.doesNotMatch(text, /priya\.r@/);
  assert.deepEqual(hits.map((h) => h.kind), ['email']);
});

test('start: the origin is redacted too, in front matter and in ADDED.md', () => {
  const { root, write } = makeWiki();
  const md = addStart({ root, file: write('notes.md', 'Fact.\n'), knowledgeArea: 'demo', origin: 'email from jane@example.com', now: NOW, timeZone: 'UTC' });
  assert.match(fs.readFileSync(path.join(root, md.path), 'utf8'), /origin: "email from \[removed: email\]"/);
  assert.deepEqual(md.hits, [{ kind: 'email', in: 'origin' }]);
  addStart({ root, file: write('usage.csv', 'site\n'), knowledgeArea: 'demo', origin: 'call +61 3 9000 1234', now: NOW, timeZone: 'UTC' });
  assert.equal(readAdded(path.join(root, 'knowledge-areas/demo/sources'))[0].origin, 'call [removed: phone]');
  assert.doesNotThrow(() => addFinish({ root, source: md.path, verdict: 'clean' }));
});

test('finish clean: refuses an ADDED.md row whose origin still has a private value', () => {
  const { root, write } = makeWiki();
  const { path: rel } = addStart({ root, file: write('usage.csv', 'site\n'), knowledgeArea: 'demo', origin: 'team drive', now: NOW });
  const added = path.join(root, 'knowledge-areas/demo/sources/ADDED.md');
  fs.writeFileSync(added, fs.readFileSync(added, 'utf8').replace('team drive', 'from jane@example.com'));
  assert.throws(() => addFinish({ root, source: rel, verdict: 'clean' }), /ADDED\.md still has email in the origin of usage\.csv/);
});

test('finish hold: a held --replace leaves the committed version and its row in place', () => {
  const { root, write } = makeWiki();
  const sources = path.join(root, 'knowledge-areas/demo/sources');
  const { path: rel } = addStart({ root, file: write('usage.csv', 'site\nnorth\n'), knowledgeArea: 'demo', origin: 'monday', now: NOW });
  addFinish({ root, source: rel, verdict: 'clean' });
  addStart({ root, file: write('usage.csv', 'site\nprivate\n'), knowledgeArea: 'demo', origin: 'friday', replace: true, now: NOW });
  addFinish({ root, source: rel, verdict: 'hold', reason: 'unsure' });
  assert.equal(fs.readFileSync(path.join(root, rel), 'utf8'), 'site\nnorth\n');
  assert.equal(fs.readFileSync(path.join(root, 'knowledge-areas/demo/held/usage.csv'), 'utf8'), 'site\nprivate\n');
  assert.deepEqual(readAdded(sources).map((r) => r.origin), ['monday']);
  assert.equal(git(root, 'status', '--short').trim(), '');
});

test('finish hold: refuses a second hold of a name that is already held', () => {
  const { root, write } = makeWiki();
  const { path: rel } = addStart({ root, file: write('notes.md', 'Friday.\n'), knowledgeArea: 'demo', now: NOW });
  addFinish({ root, source: rel, verdict: 'hold', reason: 'unsure' });
  addStart({ root, file: write('notes.md', 'Saturday.\n'), knowledgeArea: 'demo', now: NOW });
  assert.throws(() => addFinish({ root, source: rel, verdict: 'hold', reason: 'unsure' }), /held\/notes\.md is already waiting for a person/);
  assert.match(fs.readFileSync(path.join(root, 'knowledge-areas/demo/held/notes.md'), 'utf8'), /Friday/);
  assert.match(fs.readFileSync(path.join(root, rel), 'utf8'), /Saturday/);
});

// ---------- The command line prints the redaction rules ----------

const ADD = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'add.mjs');
const RULES = fs.readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'rules', 'redaction.md'), 'utf8');

function cliWiki(on) {
  const { root, write } = makeWiki();
  fs.mkdirSync(path.join(root, 'rules'));
  fs.writeFileSync(path.join(root, 'rules', 'redaction.md'), RULES);
  fs.writeFileSync(path.join(root, 'wiki.config.json'), JSON.stringify({ timestamps: { format: 'YYYY-MM-DD HH:mm' }, rules: { on } }));
  const run = (file) => spawnSync(process.execPath, [ADD, 'start', file, '--knowledge-area', 'demo', '--root', root], { encoding: 'utf8' });
  return { root, write, run };
}

test('start refuses before copying when public or private is not picked', () => {
  const { root, write, run } = cliWiki([]);
  const r = run(write('notes.md', '# Notes\n'));
  assert.equal(r.status, 1);
  assert.match(r.stderr, /nothing picked: a builder adds one of WIKI_PRIVATE, WIKI_PUBLIC/);
  assert.equal(fs.existsSync(path.join(root, 'knowledge-areas', 'demo', 'sources', 'notes.md')), false);
});

test('start prints the rules with only the picked options', () => {
  const { write, run } = cliWiki(['WIKI_PUBLIC', 'REDACT_INTERNAL_LINK', 'REDACT_CUSTOMER_IDS']);
  const r = run(write('notes.md', '# Notes\n'));
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /Redaction rules for this wiki/);
  assert.match(r.stdout, /\{#REDACT_CONTACT\}/);
  assert.match(r.stdout, /name with their role.*\{#WIKI_PUBLIC\}/);
  assert.match(r.stdout, /\{#REDACT_INTERNAL_LINK\}/);
  assert.match(r.stdout, /\{#REDACT_CUSTOMER_IDS\}/);
  assert.doesNotMatch(r.stdout, /WIKI_PRIVATE|KEEP_WORK_EMAILS|REDACT_CHAT_NOISE/);
});

test('start refuses a public wiki without the options it builds on', () => {
  const { run, write } = cliWiki(['WIKI_PUBLIC']);
  const r = run(write('notes.md', '# Notes\n'));
  assert.equal(r.status, 1);
  assert.match(r.stderr, /WIKI_PUBLIC builds on REDACT_INTERNAL_LINK.*WIKI_PUBLIC builds on REDACT_CUSTOMER_IDS/);
});

// ---------- The options that change pass 1 ----------

test('redact: KEEP_WORK_EMAILS keeps an email at a work domain or its subdomain, and removes the rest', () => {
  const text = 'Ana: ana@team.example.com, Bo: bo@mail.team.example.com, Cy: cy@gmail.com, Di: di@team.example.com.au';
  const { text: out, hits } = redact(text, { keepEmailDomains: ['team.example.com'] });
  assert.equal(out, 'Ana: ana@team.example.com, Bo: bo@mail.team.example.com, Cy: [removed: email], Di: [removed: email]');
  assert.equal(hits.length, 2);
});

test('redact: REDACT_INTERNAL_LINK removes a link to an internal host, with or without its scheme', () => {
  const text = [
    'See https://team.atlassian.example/browse/OPS-12 and wiki.corp.example/pages/42.',
    'Docs at [the guide](https://docs.corp.example/setup?x=1).',
    'Public: https://corp.example.com/about, https://notcorp.example/x, mail me@corp.example.',
  ].join('\n');
  const { text: out, hits } = redact(text, { internalHosts: ['team.atlassian.example', 'corp.example'] });
  assert.equal(out, [
    'See [removed: internal link] and [removed: internal link].',
    'Docs at [the guide]([removed: internal link]).',
    'Public: https://corp.example.com/about, https://notcorp.example/x, mail [removed: email].',
  ].join('\n'));
  assert.deepEqual(hits.map((h) => h.kind), ['internal link', 'internal link', 'internal link', 'email']);
});

test('redact: a host with a path removes only the links under that path', () => {
  const text = 'PR https://github.com/team-org/app/pull/7, repo github.com/team-org. Public: https://github.com/team-org-two/x and https://github.com/nodejs/node.';
  const { text: out, hits } = redact(text, { internalHosts: ['github.com/team-org'] });
  assert.equal(out, 'PR [removed: internal link], repo [removed: internal link]. Public: https://github.com/team-org-two/x and https://github.com/nodejs/node.');
  assert.equal(hits.length, 2);
});

test('redact: a key inside an internal link goes with the link, as one hit', () => {
  const { text, hits } = redact('https://ci.corp.example/run?token=ghp_abcdefghijklmnopqrstuvwx', { internalHosts: ['corp.example'] });
  assert.equal(text, '[removed: internal link]');
  assert.deepEqual(hits, [{ kind: 'internal link', line: 1 }]);
});

function optionWiki(on, redaction) {
  const { root, write } = makeWiki();
  fs.writeFileSync(path.join(root, 'wiki.config.json'), JSON.stringify({ timestamps: { format: 'YYYY-MM-DD HH:mm' }, rules: { on }, redaction }));
  return { root, write };
}

test('settings: a host list counts only while its option is on', () => {
  const lists = { workEmailDomains: ['team.example.com'], internalHosts: ['corp.example'] };
  assert.deepEqual(redactionSettings(optionWiki(['WIKI_PRIVATE'], lists).root), { keepEmailDomains: [], internalHosts: [], people: [] });
  assert.deepEqual(redactionSettings(optionWiki(['WIKI_PRIVATE', 'KEEP_WORK_EMAILS', 'REDACT_INTERNAL_LINK'], lists).root),
    { keepEmailDomains: ['team.example.com'], internalHosts: ['corp.example'], people: [] });
});

test('settings: KEEP_WORK_EMAILS with no work domains is refused', () => {
  const { root } = optionWiki(['WIKI_PRIVATE', 'KEEP_WORK_EMAILS'], {});
  assert.throws(() => redactionSettings(root), /KEEP_WORK_EMAILS is on, but redaction\.workEmailDomains .* is empty/);
});

test('start and finish: a kept work email passes the gate, an internal link is removed', () => {
  const { root, write } = optionWiki(['WIKI_PRIVATE', 'KEEP_WORK_EMAILS', 'REDACT_INTERNAL_LINK'],
    { workEmailDomains: ['team.example.com'], internalHosts: ['corp.example'] });
  const { path: rel, hits } = addStart({ root, file: write('notes.md', 'Ask ana@team.example.com. Ticket: https://jira.corp.example/OPS-1\n'), knowledgeArea: 'demo', now: NOW });
  assert.deepEqual(hits.map((h) => h.kind), ['internal link']);
  assert.match(fs.readFileSync(path.join(root, rel), 'utf8'), /Ask ana@team\.example\.com\. Ticket: \[removed: internal link\]/);
  assert.deepEqual(addFinish({ root, source: rel, verdict: 'clean' }), { committed: rel });
});

// ---------- The people file swaps names in a public wiki ----------

const JANE = [{ name: 'Jane Doe', aliases: ['Jane', 'JD'], organization: 'Example Co', role: 'support lead' }];

test('redact: a listed name or alias becomes its role, longest name first', () => {
  const { text, hits } = redact('Ask Jane Doe, then JD. Janet is not Jane\'s twin.', { people: JANE });
  assert.equal(text, 'Ask the support lead, then the support lead. Janet is not the support lead\'s twin.');
  assert.deepEqual(hits.map((h) => h.kind), ['name', 'name', 'name']);
});

test('redact: a role at the start of a line, a list item, a table cell or a sentence starts with a capital', () => {
  const text = 'Jane said yes.\n- Jane will ship.\n| Jane | owner |\n1. Jane\nDone. Jane agreed: Jane too.';
  assert.equal(redact(text, { people: JANE }).text,
    'The support lead said yes.\n- The support lead will ship.\n| The support lead | owner |\n1. The support lead\nDone. The support lead agreed: the support lead too.');
});

test('redact: a bare possessive after a name ending in s becomes the role\'s, and a closing quote stays', () => {
  const JAMES = [{ name: 'James', aliases: [], organization: 'Example Co', role: 'tester' }, ...JANE];
  assert.equal(redact('James\' work and James’ notes. She said \'Jane\' twice.', { people: JAMES }).text,
    'The tester\'s work and the tester’s notes. She said \'the support lead\' twice.');
});

test('redact: a name inside an email goes with the email', () => {
  assert.equal(redact('Mail jane@example.com', { people: JANE }).text, 'Mail [removed: email]');
});

const PEOPLE_TABLE = '| Name | Also known as | Organization | Role |\n|---|---|---|---|\n| Jane Doe | Jane | Example Co | support lead |\n';

test('settings: names are swapped only in a public wiki with PEOPLE_FILE on', () => {
  const pub = optionWiki(['WIKI_PUBLIC', 'REDACT_INTERNAL_LINK', 'REDACT_CUSTOMER_IDS', 'PEOPLE_FILE'], {});
  fs.mkdirSync(path.join(pub.root, '.agents'));
  fs.writeFileSync(path.join(pub.root, '.agents', 'people.local.md'), PEOPLE_TABLE);
  assert.equal(redactionSettings(pub.root).people[0].role, 'support lead');
  const priv = optionWiki(['WIKI_PRIVATE', 'PEOPLE_FILE'], {});
  fs.writeFileSync(path.join(priv.root, 'people.md'), PEOPLE_TABLE);
  assert.deepEqual(redactionSettings(priv.root).people, []);
});

test('finish clean: refuses a source that still holds a listed name', () => {
  const { root, write } = optionWiki(['WIKI_PUBLIC', 'REDACT_INTERNAL_LINK', 'REDACT_CUSTOMER_IDS', 'PEOPLE_FILE'], {});
  fs.mkdirSync(path.join(root, '.agents'));
  fs.writeFileSync(path.join(root, '.agents', 'people.local.md'), PEOPLE_TABLE);
  const { path: rel, hits } = addStart({ root, file: write('notes.md', 'Jane owns it.\n'), knowledgeArea: 'demo', now: NOW });
  assert.deepEqual(hits.map((h) => h.kind), ['name']);
  assert.match(fs.readFileSync(path.join(root, rel), 'utf8'), /The support lead owns it\./);
  fs.appendFileSync(path.join(root, rel), 'Jane Doe agreed.\n');
  assert.throws(() => addFinish({ root, source: rel, verdict: 'clean' }), /still has name on line/);
});

test('start prints the people file after the rules, and refuses when it is missing', () => {
  const { root, write, run } = cliWiki(['WIKI_PRIVATE', 'PEOPLE_FILE']);
  const missing = run(write('notes.md', '# Notes\n'));
  assert.equal(missing.status, 1);
  assert.match(missing.stderr, /PEOPLE_FILE is on, but people\.md is missing/);
  fs.writeFileSync(path.join(root, 'people.md'), PEOPLE_TABLE);
  const r = run(write('notes.md', 'Jane owns it.\n'));
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /----- People file: people\.md -----\n\| Name \|/);
  assert.match(fs.readFileSync(path.join(root, 'knowledge-areas', 'demo', 'sources', 'notes.md'), 'utf8'), /Jane owns it/);
});

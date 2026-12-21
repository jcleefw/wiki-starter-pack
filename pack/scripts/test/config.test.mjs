// Tests for wiki.config.json: the shipped file, defaults, and what a broken config says.
//   node --test scripts/test/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { loadConfig, DEFAULT_CONFIG, DEFAULT_ROOT, CONFIG_FILE } from '../lib.mjs';

function wikiWith(content) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wiki-config-'));
  if (content !== undefined) fs.writeFileSync(path.join(dir, CONFIG_FILE), content);
  return dir;
}

test('config: the shipped file loads and matches the defaults', () => {
  const config = loadConfig(DEFAULT_ROOT);
  assert.deepEqual(config, JSON.parse(JSON.stringify(DEFAULT_CONFIG)));
  assert.equal(config.timestamps.format, 'YYYY-MM-DD HH:mm');
});

test('config: a missing file gives the defaults', () => {
  assert.deepEqual(loadConfig(wikiWith()), JSON.parse(JSON.stringify(DEFAULT_CONFIG)));
});

test('config: a project sets its own format and subject kind, the rest stays default', () => {
  const config = loadConfig(wikiWith('{ "timestamps": { "format": "DD/MM/YYYY HH:mm" }, "subjectKind": "service" }'));
  assert.equal(config.timestamps.format, 'DD/MM/YYYY HH:mm');
  assert.equal(config.subjectKind, 'service');
});

test('config: keys the pack does not know are kept', () => {
  assert.deepEqual(loadConfig(wikiWith('{ "extra": [1] }')).extra, [1]);
});

test('config: broken JSON throws and names the file', () => {
  assert.throws(() => loadConfig(wikiWith('{ "timestamps": ')), /wiki\.config\.json is not valid JSON/);
  assert.throws(() => loadConfig(wikiWith('[]')), /one JSON object/);
});

test('config: a bad format or subject kind throws and says why', () => {
  assert.throws(() => loadConfig(wikiWith('{ "timestamps": { "format": "YYYY-MM" } }')), /timestamps\.format: needs DD/);
  assert.throws(() => loadConfig(wikiWith('{ "timestamps": { "format": "YYYY-MM-DD hh:mm" } }')), /unknown letters "h"/);
  assert.throws(() => loadConfig(wikiWith('{ "subjectKind": "" }')), /subjectKind/);
});

test('config: a project adds keywords and the defaults stay, a bad keyword throws', () => {
  const config = loadConfig(wikiWith('{ "keywords": { "tldr": "Answer in one line." } }'));
  assert.equal(config.keywords.tldr, 'Answer in one line.');
  assert.equal(config.keywords.discuss, DEFAULT_CONFIG.keywords.discuss);
  assert.throws(() => loadConfig(wikiWith('{ "keywords": { "tldr": "" } }')), /keywords must map/);
  assert.throws(() => loadConfig(wikiWith('{ "keywords": ["tldr"] }')), /keywords must map/);
});

test('config: decisions.rowLimit defaults to 100, a project sets its own, a bad one throws', () => {
  assert.equal(loadConfig(wikiWith()).decisions.rowLimit, 100);
  assert.equal(loadConfig(wikiWith('{ "decisions": { "rowLimit": 150 } }')).decisions.rowLimit, 150);
  assert.throws(() => loadConfig(wikiWith('{ "decisions": { "rowLimit": 0 } }')), /decisions\.rowLimit/);
  assert.throws(() => loadConfig(wikiWith('{ "decisions": { "rowLimit": "100" } }')), /decisions\.rowLimit/);
});

test('config: decisions.trimAfter defaults to 30, survives a project that sets only rowLimit, a bad one throws', () => {
  assert.equal(loadConfig(wikiWith()).decisions.trimAfter, 30);
  assert.equal(loadConfig(wikiWith('{ "decisions": { "rowLimit": 150 } }')).decisions.trimAfter, 30);
  assert.equal(loadConfig(wikiWith('{ "decisions": { "trimAfter": 40 } }')).decisions.trimAfter, 40);
  assert.throws(() => loadConfig(wikiWith('{ "decisions": { "trimAfter": 0 } }')), /decisions\.trimAfter/);
});

test('config: sources.heldWarnAt defaults to 5, a bad one throws', () => {
  assert.equal(loadConfig(wikiWith()).sources.heldWarnAt, 5);
  assert.equal(loadConfig(wikiWith('{ "sources": { "heldWarnAt": 8 } }')).sources.heldWarnAt, 8);
  assert.throws(() => loadConfig(wikiWith('{ "sources": { "heldWarnAt": 0 } }')), /sources\.heldWarnAt/);
});

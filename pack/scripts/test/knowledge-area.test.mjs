// Tests for the knowledge area writer.
//   node --test scripts/test/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { writeKnowledgeArea } from '../knowledge-area.mjs';
import { knowledgeAreaDir } from '../lib.mjs';

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'ka-'));

test('a new knowledge area gets its json, a decisions file and the empty source and page folders', () => {
  const root = tmp();
  const files = writeKnowledgeArea(root, 'billing', 'a-lead');
  assert.deepEqual(files.slice(0, 2), ['knowledge-areas/billing/knowledge-area.json', 'knowledge-areas/billing/decisions.md']);
  assert.deepEqual(files.slice(2), ['sources', 'pages/subjects', 'pages/concepts', 'pages/how-to'].map((d) => `knowledge-areas/billing/${d}/.gitkeep`));
  assert.ok(!fs.existsSync(path.join(root, 'knowledge-areas/billing/pages/answers')), 'no answers folder');
  assert.ok(!fs.existsSync(path.join(root, 'knowledge-areas/billing/index.md')), 'index.md waits for the first ingest');
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(root, files[0]), 'utf8')), { name: 'billing', parent: null, owner: 'a-lead' });
  assert.match(fs.readFileSync(path.join(root, files[1]), 'utf8'), /^Topics:$/m);
  assert.doesNotThrow(() => knowledgeAreaDir(root, 'billing'));
});

test('a bad name and a repeat are refused', () => {
  const root = tmp();
  assert.throws(() => writeKnowledgeArea(root, 'Bad Name'), /lower case/);
  writeKnowledgeArea(root, 'one');
  assert.throws(() => writeKnowledgeArea(root, 'one'), /already exists/);
});

test('an example knowledge area holds an example topic and row, a plain one holds none', () => {
  const root = tmp();
  const [, plain] = writeKnowledgeArea(root, 'plain');
  const [, withExample] = writeKnowledgeArea(root, 'shown', '', { example: true });
  assert.doesNotMatch(fs.readFileSync(path.join(root, plain), 'utf8'), /Example topic/);
  const text = fs.readFileSync(path.join(root, withExample), 'utf8');
  assert.match(text, /^Topics: Example topic$/m);
  assert.match(text, /^## Example topic$/m);
  assert.match(text, /\| YYYY-MM-DD \| Example row/);
  assert.match(fs.readFileSync(path.join(root, 'knowledge-areas/shown/AGENTS.md'), 'utf8'), /^# Agent instructions: shown$/m);
  assert.equal(fs.readFileSync(path.join(root, 'knowledge-areas/shown/CLAUDE.md'), 'utf8'), '@AGENTS.md\n');
  assert.equal(fs.existsSync(path.join(root, 'knowledge-areas/plain/AGENTS.md')), false);
});

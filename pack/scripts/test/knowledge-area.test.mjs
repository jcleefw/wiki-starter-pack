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

test('a new knowledge area gets its json and a decisions file, and no more', () => {
  const root = tmp();
  const files = writeKnowledgeArea(root, 'billing', 'a-lead');
  assert.deepEqual(files, ['knowledge-areas/billing/knowledge-area.json', 'knowledge-areas/billing/decisions.md']);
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

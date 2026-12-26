// Tests for the people file: reading it, and refusing when it is missing.
//   node --test scripts/test/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parsePeople, readPeople, PEOPLE_FILE } from '../people.mjs';

const TABLE = '# People\n\n| Name | Also known as | Organization | Role |\n|---|---|---|---|\n| Jane Doe | Jane, JD | Example Co | support lead |\n| Bo Li | | Vendor Ltd | vendor engineer |\n';

function wiki(on, files = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'wiki-people-'));
  fs.writeFileSync(path.join(root, 'wiki.config.json'), JSON.stringify({ rules: { on } }));
  for (const [rel, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    fs.writeFileSync(path.join(root, rel), text);
  }
  return root;
}

test('parse: one entry per row, with aliases split on commas', () => {
  assert.deepEqual(parsePeople(TABLE), [
    { name: 'Jane Doe', aliases: ['Jane', 'JD'], organization: 'Example Co', role: 'support lead' },
    { name: 'Bo Li', aliases: [], organization: 'Vendor Ltd', role: 'vendor engineer' },
  ]);
});

test('parse: refuses a file with no table, and a row with no name or role', () => {
  assert.throws(() => parsePeople('# People\n'), /needs a table with the columns/);
  assert.throws(() => parsePeople('| Name | Also known as | Organization | Role |\n|---|---|---|---|\n| Jane | | Co | |\n'), /line 3: every row needs a Name and a Role/);
});

test('read: null while PEOPLE_FILE is off, people.md while on in any wiki, and a refusal when it is missing', () => {
  assert.equal(readPeople(wiki(['WIKI_PRIVATE'], { [PEOPLE_FILE]: TABLE })), null);
  const r = readPeople(wiki(['WIKI_PUBLIC', 'PEOPLE_FILE'], { [PEOPLE_FILE]: TABLE }));
  assert.equal(r.path, PEOPLE_FILE);
  assert.equal(r.people.length, 2);
  assert.equal(readPeople(wiki(['WIKI_PRIVATE', 'PEOPLE_FILE'], { [PEOPLE_FILE]: TABLE })).path, PEOPLE_FILE);
  assert.throws(() => readPeople(wiki(['WIKI_PRIVATE', 'PEOPLE_FILE'])), /PEOPLE_FILE is on, but people\.md is missing/);
});

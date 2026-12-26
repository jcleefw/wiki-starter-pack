// Tests for the people file: reading it, where it lives, and the public wiki check.
//   node --test scripts/test/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parsePeople, readPeople, peoplePath, PEOPLE_SHARED, PEOPLE_LOCAL } from '../people.mjs';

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

test('path: a public wiki keeps the file local, a private wiki shares it', () => {
  assert.equal(peoplePath(new Set(['WIKI_PUBLIC'])), PEOPLE_LOCAL);
  assert.equal(peoplePath(new Set(['WIKI_PRIVATE'])), PEOPLE_SHARED);
});

test('read: null while PEOPLE_FILE is off, the file while on, and a refusal when it is missing', () => {
  assert.equal(readPeople(wiki(['WIKI_PUBLIC'], { [PEOPLE_LOCAL]: TABLE })), null);
  const r = readPeople(wiki(['WIKI_PUBLIC', 'PEOPLE_FILE'], { [PEOPLE_LOCAL]: TABLE }));
  assert.equal(r.path, PEOPLE_LOCAL);
  assert.equal(r.people.length, 2);
  assert.equal(readPeople(wiki(['WIKI_PRIVATE', 'PEOPLE_FILE'], { [PEOPLE_SHARED]: TABLE })).path, PEOPLE_SHARED);
  assert.throws(() => readPeople(wiki(['WIKI_PUBLIC', 'PEOPLE_FILE'], { [PEOPLE_SHARED]: TABLE })), /PEOPLE_FILE is on, but \.agents\/people\.local\.md is missing/);
});

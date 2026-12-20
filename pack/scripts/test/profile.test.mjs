// Tests for the private profile and the time zone the scripts take from it.
//   node --test scripts/test/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { PROFILE_FILE, readProfile, missingKeys, setAnswer, timeZoneOf, isZone, pendingQuestion } from '../profile.mjs';
import { addStart } from '../add.mjs';

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'wiki-profile-'));

test('isZone: IANA names and UTC pass, offsets and words do not', () => {
  assert.ok(isZone('Europe/Berlin'));
  assert.ok(isZone('America/Argentina/Buenos_Aires'));
  assert.ok(isZone('UTC'));
  for (const bad of ['GMT+8', 'Mars/Base', 'berlin', '']) assert.equal(isZone(bad), false, bad);
});

test('set: saves a valid answer, refuses a bad one, and "skip" counts as answered', () => {
  const root = tmp();
  assert.deepEqual(missingKeys(readProfile(root)), ['TIMEZONE', 'USER_TYPE', 'USER_NAME']);
  assert.equal(setAnswer(root, 'TIMEZONE', 'Asia/Singapore').ok, true);
  const bad = setAnswer(root, 'USER_TYPE', 'admin');
  assert.equal(bad.ok, false);
  assert.match(bad.error, /reader, maintainer, builder, knowledge-area-owner/);
  assert.equal(setAnswer(root, 'USER_NAME', 'skip').ok, true);
  assert.deepEqual(readProfile(root), { TIMEZONE: 'Asia/Singapore', USER_NAME: 'skipped' });
  assert.deepEqual(missingKeys(readProfile(root)), ['USER_TYPE']);
  assert.equal(setAnswer(root, 'COLOUR', 'blue').ok, false);
});

test('set: keys another tool wrote are kept', () => {
  const root = tmp();
  fs.mkdirSync(path.join(root, '.agents'));
  fs.writeFileSync(path.join(root, PROFILE_FILE), 'KEYWORDS=seen\n');
  setAnswer(root, 'USER_TYPE', 'builder');
  assert.deepEqual(readProfile(root), { KEYWORDS: 'seen', USER_TYPE: 'builder' });
});

test('timeZoneOf: the profile first, else the machine', () => {
  const root = tmp();
  assert.equal(timeZoneOf(root), Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC');
  setAnswer(root, 'TIMEZONE', 'Pacific/Auckland');
  assert.equal(timeZoneOf(root), 'Pacific/Auckland');
});

test('add start writes the added time in the profile time zone', () => {
  const root = tmp();
  fs.writeFileSync(path.join(root, 'wiki.config.json'), '{ "timestamps": { "format": "YYYY-MM-DD HH:mm" } }');
  fs.mkdirSync(path.join(root, 'knowledge-areas', 'demo'), { recursive: true });
  fs.writeFileSync(path.join(root, 'knowledge-areas', 'demo', 'knowledge-area.json'), '{ "name": "demo" }\n');
  setAnswer(root, 'TIMEZONE', 'Pacific/Auckland');
  const file = path.join(tmp(), 'notes.md');
  fs.writeFileSync(file, 'Notes.\n');
  const r = addStart({ root, file, knowledgeArea: 'demo', now: new Date(Date.UTC(2026, 2, 2, 23, 5)) });
  assert.match(fs.readFileSync(path.join(root, r.path), 'utf8'), /^added: "?2026-03-03 12:05"?$/m);
});

test('pendingQuestion: asks the first missing key, and is empty once all are answered', () => {
  const text = pendingQuestion({ TIMEZONE: 'UTC' });
  assert.match(text, /ask this one question.*USER_TYPE/);
  assert.match(text, /profile\.mjs set USER_TYPE <value>/);
  assert.match(text, /next one \(USER_NAME\)/);
  assert.equal(pendingQuestion({ TIMEZONE: 'UTC', USER_TYPE: 'reader', USER_NAME: 'skipped' }), '');
});

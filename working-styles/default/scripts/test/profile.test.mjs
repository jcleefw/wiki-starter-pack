// Tests for the private profile: validation, saving, skipping, missing keys.
//   node --test working-styles/default/scripts/test/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { isZone, missingKeys, readProfile, setAnswer } from '../profile.mjs';

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'profile-'));

test('accepts IANA zones and refuses other text', () => {
  assert.equal(isZone('Australia/Sydney'), true);
  assert.equal(isZone('Asia/Kuala_Lumpur'), true);
  assert.equal(isZone('AEDT'), false);
  assert.equal(isZone('Sydney'), false);
});

test('saves an answer, then lists only the unanswered keys', () => {
  const root = tmp();
  assert.deepEqual(missingKeys(readProfile(root)), ['TIMEZONE', 'USER_TYPE', 'USER_NAME', 'KEYWORDS']);
  assert.equal(setAnswer(root, 'TIMEZONE', 'Australia/Sydney').ok, true);
  assert.equal(readProfile(root).TIMEZONE, 'Australia/Sydney');
  assert.deepEqual(missingKeys(readProfile(root)), ['USER_TYPE', 'USER_NAME', 'KEYWORDS']);
});

test('refuses a bad value and an unknown key, and skip counts as answered', () => {
  const root = tmp();
  assert.equal(setAnswer(root, 'TIMEZONE', 'AEDT').ok, false);
  assert.equal(setAnswer(root, 'USER_TYPE', 'admin').ok, false);
  assert.equal(setAnswer(root, 'USER_TYPE', 'maintainer').ok, true);
  assert.equal(setAnswer(root, 'COLOUR', 'red').ok, false);
  assert.equal(setAnswer(root, 'USER_NAME', 'skip').ok, true);
  assert.equal(readProfile(root).USER_NAME, 'skipped');
  assert.equal(missingKeys(readProfile(root)).includes('USER_NAME'), false);
});

test('KEYWORDS is an acknowledgement saved as seen, and every user type is asked it', () => {
  const root = tmp();
  assert.equal(setAnswer(root, 'KEYWORDS', 'proof').ok, false);
  assert.equal(setAnswer(root, 'KEYWORDS', 'Seen').ok, true);
  assert.equal(readProfile(root).KEYWORDS, 'seen');
  for (const type of ['reader', 'knowledge-area-owner']) {
    const r = tmp();
    assert.equal(setAnswer(r, 'USER_TYPE', type).ok, true);
    assert.equal(missingKeys(readProfile(r)).includes('KEYWORDS'), true);
    assert.equal(setAnswer(r, 'KEYWORDS', 'skip').ok, true);
    assert.equal(missingKeys(readProfile(r)).includes('KEYWORDS'), false);
  }
});

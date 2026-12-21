// Tests for the private profile: validation, saving, skipping, missing keys.
//   node --test working-styles/default/scripts/test/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { missingKeys, readProfile, setAnswer, PROFILE_FILE } from '../profile.mjs';

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'profile-'));

test('only USER_NAME is asked, and saving it leaves nothing missing', () => {
  const root = tmp();
  assert.deepEqual(missingKeys(readProfile(root)), ['USER_NAME']);
  assert.equal(setAnswer(root, 'USER_NAME', 'Quilla').ok, true);
  assert.equal(readProfile(root).USER_NAME, 'Quilla');
  assert.deepEqual(missingKeys(readProfile(root)), []);
});

test('refuses an empty name and an unknown key, and skip counts as answered', () => {
  const root = tmp();
  assert.equal(setAnswer(root, 'USER_NAME', '   ').ok, false);
  assert.equal(setAnswer(root, 'COLOUR', 'red').ok, false);
  assert.equal(setAnswer(root, 'USER_NAME', 'skip').ok, true);
  assert.equal(readProfile(root).USER_NAME, 'skipped');
  assert.deepEqual(missingKeys(readProfile(root)), []);
});

test('saving keeps answers to keys this script does not know yet', () => {
  const root = tmp();
  fs.mkdirSync(path.join(root, '.agents'), { recursive: true });
  fs.writeFileSync(path.join(root, PROFILE_FILE), 'TIMEZONE=Australia/Sydney\nUSER_NAME=Old\n');
  assert.equal(setAnswer(root, 'USER_NAME', 'New').ok, true);
  assert.deepEqual(readProfile(root), { TIMEZONE: 'Australia/Sydney', USER_NAME: 'New' });
});

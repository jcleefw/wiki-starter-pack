// Tests for the private profile: validation, saving, skipping, missing keys.
//   node --test scripts/test/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { missingKeys, readProfile, setAnswer, PROFILE_FILE } from '../profile.mjs';

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'profile-'));

test('USER_TYPE, USER_NAME and TIMEZONE are asked, and saving all leaves nothing missing', () => {
  const root = tmp();
  assert.deepEqual(missingKeys(readProfile(root)), ['USER_TYPE', 'USER_NAME', 'TIMEZONE']);
  assert.equal(setAnswer(root, 'USER_TYPE', 'builder').ok, true);
  assert.equal(setAnswer(root, 'USER_NAME', 'Quilla').ok, true);
  assert.equal(readProfile(root).USER_NAME, 'Quilla');
  assert.equal(setAnswer(root, 'TIMEZONE', 'Not/AZone').ok, false);
  assert.equal(setAnswer(root, 'TIMEZONE', 'Australia/Sydney').ok, true);
  assert.deepEqual(missingKeys(readProfile(root)), []);
});

test('USER_TYPE accepts only a known role', () => {
  const root = tmp();
  assert.equal(setAnswer(root, 'USER_TYPE', 'team lead').ok, false);
  assert.equal(setAnswer(root, 'USER_TYPE', 'knowledge-area-owner').ok, false);
  assert.equal(setAnswer(root, 'USER_TYPE', 'builder').ok, true);
  assert.equal(readProfile(root).USER_TYPE, 'builder');
});

test('USER_TYPE takes a number for its role, and refuses a number off the list', () => {
  const root = tmp();
  assert.equal(setAnswer(root, 'USER_TYPE', '2').ok, true);
  assert.equal(readProfile(root).USER_TYPE, 'maintainer');
  assert.equal(setAnswer(root, 'USER_TYPE', '3').ok, true);
  assert.equal(readProfile(root).USER_TYPE, 'builder');
  assert.equal(setAnswer(root, 'USER_TYPE', '0').ok, false);
  assert.equal(setAnswer(root, 'USER_TYPE', '4').ok, false);
  assert.equal(readProfile(root).USER_TYPE, 'builder');
});

test('refuses an empty name and an unknown key, and skip counts as answered', () => {
  const root = tmp();
  assert.equal(setAnswer(root, 'USER_NAME', '   ').ok, false);
  assert.equal(setAnswer(root, 'COLOUR', 'red').ok, false);
  assert.equal(setAnswer(root, 'USER_NAME', 'skip').ok, true);
  assert.equal(readProfile(root).USER_NAME, 'skipped');
  assert.equal(setAnswer(root, 'USER_TYPE', 'skip').ok, true);
  assert.equal(setAnswer(root, 'TIMEZONE', 'skip').ok, true);
  assert.deepEqual(missingKeys(readProfile(root)), []);
});

test('saving keeps answers to keys this script does not know yet', () => {
  const root = tmp();
  fs.mkdirSync(path.join(root, '.agents'), { recursive: true });
  fs.writeFileSync(path.join(root, PROFILE_FILE), 'TIMEZONE=Australia/Sydney\nUSER_NAME=Old\n');
  assert.equal(setAnswer(root, 'USER_NAME', 'New').ok, true);
  assert.deepEqual(readProfile(root), { TIMEZONE: 'Australia/Sydney', USER_NAME: 'New' });
});

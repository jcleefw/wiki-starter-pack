// Tests for the private profile: the role, its number shortcut and the prompt hook.
//   node --test scripts/test/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { missingKeys, readProfile, setAnswer, pendingQuestion, PROFILE_FILE } from '../profile.mjs';

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'profile-'));

test('USER_TYPE and TIMEZONE are asked, and saving both leaves nothing missing', () => {
  const root = tmp();
  assert.deepEqual(missingKeys(readProfile(root)), ['USER_TYPE', 'TIMEZONE']);
  assert.equal(setAnswer(root, 'USER_TYPE', 'maintainer').ok, true);
  assert.equal(setAnswer(root, 'TIMEZONE', 'Australia/Sydney').ok, true);
  assert.deepEqual(missingKeys(readProfile(root)), []);
});

test('USER_TYPE takes a role or its number, and nothing else', () => {
  const root = tmp();
  assert.equal(setAnswer(root, 'USER_TYPE', '3').ok, true);
  assert.equal(readProfile(root).USER_TYPE, 'builder');
  assert.equal(setAnswer(root, 'USER_TYPE', '4').ok, false);
  assert.equal(setAnswer(root, 'USER_TYPE', 'knowledge-area-owner').ok, false);
  assert.equal(setAnswer(root, 'USER_NAME', 'Quilla').ok, false);
});

test('TIMEZONE takes a zone name and nothing else', () => {
  const root = tmp();
  assert.equal(setAnswer(root, 'TIMEZONE', 'Not/AZone').ok, false);
  assert.equal(setAnswer(root, 'TIMEZONE', 'skip').ok, false);
  assert.equal(setAnswer(root, 'TIMEZONE', 'UTC').ok, true);
});

test('a key the script does not own stays in the file', () => {
  const root = tmp();
  fs.mkdirSync(path.join(root, '.agents'));
  fs.writeFileSync(path.join(root, PROFILE_FILE), 'OTHER_TOOL=keep\n');
  setAnswer(root, 'USER_TYPE', 'reader');
  assert.equal(readProfile(root).OTHER_TOOL, 'keep');
});

test('the hook asks while the role is missing, then goes quiet', () => {
  assert.match(pendingQuestion({}), /USER_TYPE/);
  assert.match(pendingQuestion({ USER_TYPE: 'reader' }), /TIMEZONE/);
  assert.equal(pendingQuestion({ USER_TYPE: 'reader', TIMEZONE: 'UTC' }), '');
});

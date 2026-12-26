// Tests for printing a rules file with only the options a wiki turned on.
//   node --test scripts/test/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { printRules, rulesProblems } from '../rules.mjs';

const PACK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const DATES = fs.readFileSync(path.join(PACK, 'rules', 'dates.md'), 'utf8');

// A wiki holding the pack's dates rules, with the given options on.
function wiki(on) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'rules-'));
  fs.mkdirSync(path.join(root, 'rules'));
  fs.writeFileSync(path.join(root, 'rules', 'dates.md'), DATES);
  if (on) fs.writeFileSync(path.join(root, 'wiki.config.json'), JSON.stringify({ rules: { on } }));
  return root;
}
const print = (on) => printRules({ root: wiki(on), topic: 'dates' });

test('nothing picked refuses and names the options to pick from', () => {
  assert.throws(() => print(), /nothing picked: a builder adds one of DATE_STATUS, DATE_DIARY/);
  assert.throws(() => print([]), /nothing picked/);
});

test('only the options that are on print', () => {
  const out = print(['DATE_STATUS']);
  assert.match(out, /\{#DATE_STATUS\}/);
  assert.doesNotMatch(out, /DATE_FACT|DATE_DIARY|DATE_TIMELINE/);
});

test('the printed options start with a line that says they are on', () => {
  assert.match(print(['DATE_STATUS']), /This wiki turned on each option that follows\. Follow every one\.\n- .*\{#DATE_STATUS\}/);
});

test('an option builds on another: both print', () => {
  const out = print(['DATE_STATUS', 'DATE_FACT']);
  assert.match(out, /\{#DATE_STATUS\}/);
  assert.match(out, /filing date.*\{#DATE_FACT\}/);
});

test('several options stack on one base', () => {
  const out = print(['DATE_STATUS', 'DATE_FACT', 'DATE_TIMELINE']);
  for (const id of ['DATE_STATUS', 'DATE_FACT', 'DATE_TIMELINE']) assert.match(out, new RegExp(`\\{#${id}\\}`));
});

test('an option without the one it builds on refuses', () => {
  assert.throws(() => print(['DATE_DIARY', 'DATE_FACT']), /DATE_FACT builds on DATE_STATUS: turn DATE_STATUS on too/);
});

test('two options that rule each other out refuse', () => {
  assert.throws(() => print(['DATE_STATUS', 'DATE_DIARY']), /DATE_DIARY and DATE_STATUS rule each other out/);
});

test('the Always rules print whatever options are on', () => {
  for (const on of [['DATE_STATUS'], ['DATE_DIARY']]) {
    const out = print(on);
    assert.match(out, /\{#DATE_FORMAT\}/);
    assert.match(out, /\{#DATE_ZONE\}/);
  }
});

test('a rules file with no options prints as it stands', () => {
  const root = wiki([]);
  fs.writeFileSync(path.join(root, 'rules', 'plain.md'), '# Plain\n\n## Keep\n\n- Keep facts.\n');
  assert.equal(printRules({ root, topic: 'plain' }), '# Plain\n\n## Keep\n\n- Keep facts.\n');
});

test('a missing topic, a bad name and a bad rules.on refuse', () => {
  assert.throws(() => printRules({ root: wiki([]), topic: 'nothing' }), /rules\/nothing\.md is missing/);
  assert.throws(() => printRules({ root: wiki([]), topic: '../x' }), /must be lower case/);
  const root = wiki();
  fs.writeFileSync(path.join(root, 'wiki.config.json'), JSON.stringify({ rules: { on: 'DATE_STATUS' } }));
  assert.throws(() => printRules({ root, topic: 'dates' }), /must be a list/);
});

test('the guard check names clashes and gaps, and lets nothing-picked pass', () => {
  assert.deepEqual(rulesProblems(wiki([])), []);
  assert.deepEqual(rulesProblems(wiki(['DATE_STATUS', 'DATE_FACT'])), []);
  assert.match(rulesProblems(wiki(['DATE_STATUS', 'DATE_DIARY'])).join('\n'), /rules\/dates\.md: DATE_DIARY and DATE_STATUS rule each other out/);
  assert.match(rulesProblems(wiki(['DATE_DIARY', 'DATE_FACT'])).join('\n'), /DATE_FACT builds on DATE_STATUS/);
  assert.match(rulesProblems(wiki(['DATE_STATUSS'])).join('\n'), /names DATE_STATUSS, which no file in rules\/ offers/);
});

test('a wiki with no rules folder has nothing to check', () => {
  assert.deepEqual(rulesProblems(fs.mkdtempSync(path.join(os.tmpdir(), 'rules-'))), []);
});

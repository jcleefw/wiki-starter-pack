// Tests for rule IDs: tags are found, and a bad or repeated ID is refused.
//   node --test working-styles/default/scripts/test/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ruleIds, ruleIdErrors, stagedRuleIdErrors } from '../rule-ids.mjs';

function workspace(agents, style) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'rule-ids-'));
  fs.mkdirSync(path.join(root, 'working-styles/default'), { recursive: true });
  fs.writeFileSync(path.join(root, 'AGENTS.md'), agents);
  fs.writeFileSync(path.join(root, 'working-styles/default/AGENTS.md'), style);
  return root;
}

test('rule ids: tags are listed with file and line', () => {
  const root = workspace('# A\n- Ask once. {#ONE_QUESTION}\n', '- Bold little. {#BOLD_FEW}\n| "x" | Do it. {#KEYWORD_X} |\n');
  assert.deepEqual(ruleIds(root).map((r) => [r.id, r.file, r.line]), [
    ['ONE_QUESTION', 'AGENTS.md', 2],
    ['BOLD_FEW', 'working-styles/default/AGENTS.md', 1],
    ['KEYWORD_X', 'working-styles/default/AGENTS.md', 2],
  ]);
});

test('rule ids: an ID used twice across the rule files, or a bad ID, is refused', () => {
  const root = workspace('- A. {#ONE_QUESTION}\n- B. {#one-question}\n', '- C. {#ONE_QUESTION}\n');
  assert.deepEqual(ruleIdErrors(ruleIds(root)).map((e) => [e.code, e.file, e.line]), [
    ['RULE_ID_BAD', 'AGENTS.md', 2],
    ['RULE_ID_DUP', 'working-styles/default/AGENTS.md', 1],
  ]);
});

test('rule ids: the guard checks only when a rule file is staged', () => {
  const root = workspace('- A. {#X}\n', '- B. {#X}\n');
  assert.equal(stagedRuleIdErrors(['README.md'], root).length, 0);
  assert.equal(stagedRuleIdErrors(['AGENTS.md'], root).length, 1);
});

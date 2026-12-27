import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { switchesBranch } from '../hooks/branch-switch.mjs';

test('commands that change the branch are caught', () => {
  for (const c of [
    'git switch main',
    'git switch -c new-branch',
    'git checkout -b new-branch origin/main',
    'git checkout main',
    'git -C /tmp/x switch main',
    'git status && git switch other',
    'gh pr checkout 14',
  ]) assert.equal(switchesBranch(c), true, c);
});

test('commands that keep the branch are not caught', () => {
  for (const c of [
    'git status',
    'git checkout -- file.md',
    'git branch -D old',
    'git log --oneline',
    'git commit -m "switch the checkout flow"',
    'echo git switch',
    'gh pr view 14',
  ]) assert.equal(switchesBranch(c), false, c);
});

test('the hook prints an ask decision for a switch and nothing otherwise', () => {
  const run = (command) =>
    execFileSync('node', ['scripts/hooks/branch-switch.mjs'], { input: JSON.stringify({ tool_input: { command } }), encoding: 'utf8' });
  assert.equal(JSON.parse(run('git switch main')).hookSpecificOutput.permissionDecision, 'ask');
  assert.equal(run('git status'), '');
});

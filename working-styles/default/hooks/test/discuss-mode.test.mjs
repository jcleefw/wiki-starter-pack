// Tests for the discuss-mode hook: what turns it on and off, and what it blocks while on.
//   node --test working-styles/default/hooks/test/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promptAction, bashWrites, refusal } from '../discuss-mode.mjs';

const HOOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../discuss-mode.mjs');

test('discuss: a message containing the word "discuss" turns it on', () => {
  assert.equal(promptAction('discuss the plan'), 'on');
  assert.equal(promptAction('Discuss'), 'on');
  assert.equal(promptAction("let's discuss"), 'on');
  assert.equal(promptAction('i want to discuss this more'), 'on');
  assert.equal(promptAction('Review the file.\n\n- Discuss only. Change nothing.'), 'on');
});

test('discuss: other words that start with "discuss" do not turn it on', () => {
  assert.equal(promptAction('we discussed it already'), null);
  assert.equal(promptAction('the discussion is done'), null);
});

test('discuss: only a message starting with "go" turns it off', () => {
  assert.equal(promptAction('go'), 'off');
  assert.equal(promptAction('Go for the fixes'), 'off');
  assert.equal(promptAction('go, then continue the discuss'), 'off');
  assert.equal(promptAction('going to lunch'), null);
});

test('discuss: a standalone "go" on the last line turns it off', () => {
  assert.equal(promptAction('The plan is fine.\n\ngo'), 'off');
  assert.equal(promptAction('Fine.\ngo.'), 'off');
  assert.equal(promptAction("let's go"), null);
});

test('discuss: blocks the user did not type do not change the mode', () => {
  assert.equal(promptAction('<ide_selection>discuss-mode.mjs: discuss</ide_selection>\nyes'), null);
  assert.equal(promptAction('<pasted_content id="a">to discuss further</pasted_content>\nrun it'), null);
  assert.equal(promptAction('<pasted_content id="2b1b">we will need to discuss</pasted_content id="2b1b">\nrun it'), null);
  assert.equal(promptAction('<pasted_content id="2b1b">to discuss</pasted_content id="2b1b">\nlet us discuss it'), 'on');
  assert.equal(promptAction('<task-notification>discuss</task-notification>\nok'), null);
  assert.equal(promptAction('<system-reminder>discuss</system-reminder>\ngo'), 'off');
});

test('discuss: approving an item does not turn it off', () => {
  assert.equal(promptAction('Approved, add the hook'), null);
  assert.equal(promptAction('approve the draft'), null);
  assert.equal(promptAction('yes'), null);
});

test('discuss: file-changing Bash is blocked', () => {
  for (const c of ['echo x > a.md', 'sed -i s/a/b/ f', 'git commit -m x', 'git add .', 'rm f', 'gh issue create', 'cat x | tee y', 'echo a=b > f', 'echo "x => y" > f']) {
    assert.equal(bashWrites(c), true, c);
  }
});

test('discuss: read-only Bash passes', () => {
  for (const c of ['git status', 'git diff --cached', 'ls -la', 'grep -n a f 2>/dev/null', 'node scripts/story-check.mjs 2>&1', 'git log --oneline', `node -e "[1].map(x => x)"`, 'node -e "a.map(x=>x*2)"', 'grep -ln text file', 'grep -rn --include=x a .']) {
    assert.equal(bashWrites(c), false, c);
  }
});

test('discuss: naming the To discuss table does not turn it on', () => {
  assert.equal(promptAction('add to discuss for monitoring'), null);
  assert.equal(promptAction('add this to the to discuss table'), null);
  assert.equal(promptAction('is the To discuss table up to date?'), null);
  assert.equal(promptAction('add a row, and I want to discuss it'), 'on');
  assert.equal(promptAction('add to discuss. then discuss the plan'), 'on');
});

test('discuss: a worktree list and a comparison pass, a real change does not', () => {
  for (const c of ['git worktree list', 'python3 -c "print(0.6 >= 0.5)"', 'node -e "a >=5"']) assert.equal(bashWrites(c), false, c);
  for (const c of ['git worktree add ../x', 'git worktree remove x', 'echo x >> f', 'echo x >f', 'git worktree list > f']) assert.equal(bashWrites(c), true, c);
});

test('discuss: mkdir passes only for plain temp paths outside the repo', () => {
  for (const c of ['mkdir -p /private/tmp/s/a', 'mkdir /tmp/a /tmp/b && ls', 'mkdir -p /tmp/a 2>/dev/null']) assert.equal(bashWrites(c, '/repo'), false, c);
  for (const c of ['mkdir docs', 'mkdir /tmp/a docs', 'mkdir -p /repo/a', 'mkdir /tmp/../repo/a', 'mkdir /tmp/$X', 'mkdir /tmp/a > f', 'mkdir /tmp/a && rm f']) assert.equal(bashWrites(c, '/repo'), true, c);
  assert.equal(bashWrites('mkdir /private/tmp/repo/a', '/tmp/repo'), true);
});

test('discuss: Edit and Write are blocked in the repo, allowed outside it', () => {
  assert.notEqual(refusal('Edit', { file_path: '/repo/AGENTS.md' }, '/repo'), '');
  assert.notEqual(refusal('Write', { file_path: '/repo/a/b.md' }, '/repo'), '');
  assert.equal(refusal('Write', { file_path: '/tmp/scratch/x.md' }, '/repo'), '');
  assert.equal(refusal('Read', { file_path: '/repo/AGENTS.md' }, '/repo'), '');
});

// The real hook, as Claude Code runs it: JSON on stdin, exit code back.
function run(dir, input) {
  return spawnSync('node', [HOOK], { input: JSON.stringify(input), env: { ...process.env, CLAUDE_PROJECT_DIR: dir }, encoding: 'utf8' });
}

test('discuss: end to end, on blocks an edit and "go" lets it through', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'discuss-'));
  const edit = { hook_event_name: 'PreToolUse', tool_name: 'Edit', tool_input: { file_path: path.join(dir, 'a.md') } };
  assert.equal(run(dir, edit).status, 0);
  run(dir, { hook_event_name: 'UserPromptSubmit', prompt: 'discuss the plan' });
  const blocked = run(dir, edit);
  assert.equal(blocked.status, 2);
  assert.match(blocked.stderr, /discuss mode is on/);
  run(dir, { hook_event_name: 'UserPromptSubmit', prompt: 'go' });
  assert.equal(run(dir, edit).status, 0);
});

test('discuss: bad input lets the call through', () => {
  const r = spawnSync('node', [HOOK], { input: 'not json', encoding: 'utf8' });
  assert.equal(r.status, 0);
});

test('proof: only at the start of a message or as "show me the proof"', () => {
  assert.equal(promptAction('proof'), 'proof');
  assert.equal(promptAction('Prove it: where is the list?'), 'proof');
  assert.equal(promptAction('SAJ already gave the list - show me the prove. where is it?'), 'proof');
  assert.equal(promptAction('show me the proof'), 'proof');
  assert.equal(promptAction('the proof of concept is done'), null);
  assert.equal(promptAction('this will improve the page'), null);
  assert.equal(promptAction('go, show me the proof'), 'off');
});

test('proof: blocks edits for one turn, and discuss mode stays on if it was on', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'proof-'));
  const edit = { hook_event_name: 'PreToolUse', tool_name: 'Edit', tool_input: { file_path: path.join(dir, 'a.md') } };
  run(dir, { hook_event_name: 'UserPromptSubmit', prompt: 'proof: where is it?' });
  const blocked = run(dir, edit);
  assert.equal(blocked.status, 2);
  assert.match(blocked.stderr, /proof mode is on/);
  run(dir, { hook_event_name: 'UserPromptSubmit', prompt: 'ok, fix it' });
  assert.equal(run(dir, edit).status, 0);
  run(dir, { hook_event_name: 'UserPromptSubmit', prompt: 'discuss this' });
  run(dir, { hook_event_name: 'UserPromptSubmit', prompt: 'proof please' });
  run(dir, { hook_event_name: 'UserPromptSubmit', prompt: 'ok' });
  assert.equal(run(dir, edit).status, 2); // the next message did not end discuss mode
});

test('discuss: the message printed when it turns on names "go" only, not "approved" as an exit', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'discuss-'));
  const r = run(dir, { hook_event_name: 'UserPromptSubmit', prompt: 'discuss the plan' });
  assert.match(r.stdout, /until the user says "go"\./);
  assert.doesNotMatch(r.stdout, /"go" or "approved"/);
});

test('discuss: the flag lives in .agents/, which Git ignores', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'discuss-'));
  run(dir, { hook_event_name: 'UserPromptSubmit', prompt: 'discuss the plan' });
  assert.equal(fs.existsSync(path.join(dir, '.agents', 'discuss.flag')), true);
  assert.equal(fs.existsSync(path.join(dir, '.claude', 'discuss.flag')), false);
});

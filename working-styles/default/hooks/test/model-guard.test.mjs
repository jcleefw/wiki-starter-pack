// Tests for the model-guard hook: which calls ask before they run.
//   node --test working-styles/default/hooks/test/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { agentReason, workflowReason, bashReason } from '../model-guard.mjs';

const HOOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../model-guard.mjs');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'model-guard-'));
fs.writeFileSync(path.join(dir, 'cheap.md'), '---\nname: redactor\nmodel: haiku\n---\n');
fs.writeFileSync(path.join(dir, 'dear.md'), '---\nname: thinker\nmodel: opus\n---\n');
const opts = { dirs: [dir], fallback: 'sonnet' };
const asks = (input, o = opts) => agentReason(input, o) !== null;

test('model guard: a cheap model runs without asking', () => {
  assert.equal(asks({}), false);
  assert.equal(asks({ model: 'haiku' }), false);
  assert.equal(asks({ subagent_type: 'redactor' }), false);
});

test('model guard: an expensive model asks, passed or pinned', () => {
  assert.equal(asks({ model: 'opus' }), true);
  assert.equal(asks({ subagent_type: 'redactor', model: 'fable' }), true);
  assert.equal(asks({ subagent_type: 'thinker' }), true);
});

test('model guard: a call that would take the main model asks', () => {
  assert.equal(asks({ subagent_type: 'fork' }), true);
  assert.equal(asks({ subagent_type: 'Explore' }), true);
  assert.equal(asks({ subagent_type: 'Plan', model: 'sonnet' }), false);
  assert.equal(asks({}, { dirs: [dir] }), true);
});

test('model guard: a workflow script that names an expensive model asks', () => {
  assert.notEqual(workflowReason({ script: "agent('x', { model: 'opus' })" }), null);
  assert.equal(workflowReason({ script: "agent('x', { model: 'haiku' })" }), null);
});

test('model guard: a headless run needs a cheap --model', () => {
  assert.notEqual(bashReason('claude -p "hi"'), null);
  assert.notEqual(bashReason('cd x && FOO=1 claude --print --model=opus hi'), null);
  assert.equal(bashReason('claude -p --model haiku "hi"'), null);
  assert.equal(bashReason('claude --version'), null);
  assert.equal(bashReason('grep -p claude file'), null);
});

test('model guard: the hook answers "ask", and stays silent on bad input', () => {
  const run = (input) => spawnSync('node', [HOOK], { input, encoding: 'utf8' });
  const asked = run(JSON.stringify({ tool_name: 'Agent', tool_input: { model: 'opus' } }));
  assert.equal(JSON.parse(asked.stdout).hookSpecificOutput.permissionDecision, 'ask');
  assert.equal(run('not json').stdout, '');
});

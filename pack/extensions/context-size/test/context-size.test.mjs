// Tests for the context-size extension.
//   node --test extensions/context-size/test/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {
  thresholds, stepOf, lastContextTokens, breakPointLine, isOn, run, userNotice, recordPaths, LOG_FILE,
} from '../context-size.mjs';

const HOOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'context-size.mjs');
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'ctx-'));
const assistant = (tokens, text = 'ok') => JSON.stringify({
  type: 'assistant',
  message: { usage: { input_tokens: 10, cache_read_input_tokens: tokens - 10, cache_creation_input_tokens: 0 }, content: [{ type: 'text', text }] },
});

// A wiki root with a config, and a transcript with the given lines.
function wiki({ config, transcript = [] } = {}) {
  const root = tmp();
  if (config) fs.writeFileSync(path.join(root, 'wiki.config.json'), JSON.stringify(config));
  const file = path.join(root, 'transcript.jsonl');
  fs.writeFileSync(file, transcript.join('\n') + '\n');
  return { root, file };
}
const hook = (root, input, args = [], env = {}) => spawnSync('node', [HOOK, '--root', root, ...args], {
  input: JSON.stringify(input), encoding: 'utf8', env: { ...process.env, CONTEXT_WARN_TOKENS: '', CONTEXT_STEP_TOKENS: '', ...env },
});

test('sizes come from env, then config, then the defaults', () => {
  assert.deepEqual(thresholds({}, {}), { warnAt: 180000, step: 30000 });
  assert.deepEqual(thresholds({ contextSize: { warnAt: 24000, step: 4000 } }, {}), { warnAt: 24000, step: 4000 });
  assert.deepEqual(thresholds({ contextSize: { warnAt: 24000, step: 4000 } }, { CONTEXT_WARN_TOKENS: '20000' }), { warnAt: 20000, step: 4000 });
  assert.deepEqual(thresholds({ contextSize: { warnAt: 24000 } }, { CONTEXT_STEP_TOKENS: '3000' }), { warnAt: 24000, step: 3000 });
});

test('a bad size is skipped, not used', () => {
  assert.deepEqual(thresholds({ contextSize: { warnAt: 'big', step: -5 } }, { CONTEXT_WARN_TOKENS: '0' }), { warnAt: 180000, step: 30000 });
  assert.deepEqual(thresholds({ contextSize: 'nope' }, {}), { warnAt: 180000, step: 30000 });
});

test('step index counts from the first size', () => {
  assert.equal(stepOf(null), -1);
  assert.equal(stepOf(179999), -1);
  assert.equal(stepOf(180000), 0);
  assert.equal(stepOf(209999), 0);
  assert.equal(stepOf(210000), 1);
  assert.equal(stepOf(25000, 24000, 4000), 0);
});

test('size is read from the last main-thread assistant message', () => {
  const side = JSON.stringify({ type: 'assistant', isSidechain: true, message: { usage: { input_tokens: 999999 } } });
  assert.equal(lastContextTokens([assistant(1000), assistant(5000), side].join('\n')), 5000);
  assert.equal(lastContextTokens('not json\n'), null);
});

test('the break-point line fires on "go" and names the records', () => {
  const wk = wiki().root;
  assert.equal(breakPointLine('discuss this', 'builder', wk), '');
  assert.match(breakPointLine('go', 'builder', wk), /write the handoff into status\.md .* record decisions in the knowledge area's decisions\.md/);
  assert.match(breakPointLine('  Go with it', 'maintainer', wk), /Break point/);
  assert.match(breakPointLine('go', 'reader', wk), /stays uncommitted at your level/);
  assert.doesNotMatch(breakPointLine('go', 'reader', wk), /record decisions in/);
});

test('in the workshop the records are under workshop/', () => {
  const root = tmp();
  fs.mkdirSync(path.join(root, 'workshop'));
  fs.writeFileSync(path.join(root, 'workshop', 'decisions.md'), '');
  assert.equal(recordPaths(root).status, 'workshop/status.md');
  assert.match(breakPointLine('go', 'builder', root), /workshop\/status\.md .* workshop\/decisions\.md/);
});

test('the option is off until CONTEXT_SIZE is in rules.on, and --always skips the check', () => {
  assert.equal(isOn(wiki().root), false);
  assert.equal(isOn(wiki({ config: { rules: { on: ['WIKI_PRIVATE'] } } }).root), false);
  assert.equal(isOn(wiki({ config: { rules: { on: ['CONTEXT_SIZE'] } } }).root), true);
  assert.equal(isOn(wiki().root, true), true);
});

test('a warning prints once per step, and the plain size line fills the gaps', () => {
  const { root, file } = wiki({ transcript: [assistant(200000)] });
  const log = path.join(root, LOG_FILE);
  const args = { transcript: file, session: 's1', tokens: 200000, size: fs.statSync(file).size, rule: 'the rule' };
  const first = run(args, log);
  assert.match(first, /about 200K tokens \(warning step 1\)/);
  assert.match(first, /\(the rule\)/);
  assert.match(userNotice(first), /^Context warning: about 200K tokens, step 1\./);
  assert.equal(run(args, log), 'Context size: about 200K tokens.');
  assert.match(run({ ...args, tokens: 215000 }, log), /warning step 2/);
});

test('a smaller window warns earlier', () => {
  const { root, file } = wiki({ transcript: [assistant(26000)] });
  const out = run({ transcript: file, session: 's1', tokens: 26000, size: 1, warnAt: 24000, step: 4000 }, path.join(root, LOG_FILE));
  assert.match(out, /warning step 1/);
  assert.equal(run({ transcript: file, session: 's2', tokens: 20000, size: 1, warnAt: 24000, step: 4000 }, path.join(root, LOG_FILE)), 'Context size: about 20K tokens.');
});

test('a warning is ignored when later replies never mention compacting, and the third is a violation', () => {
  const lines = [assistant(200000)];
  const { root, file } = wiki({ transcript: lines });
  const log = path.join(root, LOG_FILE);
  const at = (tokens) => run({ transcript: file, session: 's1', tokens, size: fs.statSync(file).size }, log);
  at(200000);
  for (const tokens of [230000, 260000, 290000]) {
    fs.appendFileSync(file, assistant(tokens, 'carrying on') + '\n');
    const out = at(tokens);
    if (tokens === 290000) assert.match(out, /PERFORMANCE VIOLATION: 3 earlier warnings were ignored/);
  }
});

test('a reply that mentions compacting counts as heard', () => {
  const { root, file } = wiki({ transcript: [assistant(200000)] });
  const log = path.join(root, LOG_FILE);
  run({ transcript: file, session: 's1', tokens: 200000, size: 0 }, log);
  fs.appendFileSync(file, assistant(205000, 'Safe to compact now.') + '\n');
  const out = run({ transcript: file, session: 's1', tokens: 230000, size: fs.statSync(file).size }, log);
  assert.doesNotMatch(out, /ignored/);
});

test('the hook is silent while the option is off', () => {
  const { root, file } = wiki({ config: { rules: { on: [] } }, transcript: [assistant(250000)] });
  const r = hook(root, { transcript_path: file, session_id: 's', prompt: 'go' });
  assert.equal(r.status, 0);
  assert.equal(r.stdout, '');
});

test('the hook warns when the option is on, with the sizes from the config', () => {
  const { root, file } = wiki({ config: { rules: { on: ['CONTEXT_SIZE'] }, contextSize: { warnAt: 24000, step: 4000 } }, transcript: [assistant(26000)] });
  const r = hook(root, { transcript_path: file, session_id: 's', prompt: 'hello' });
  assert.equal(r.status, 0);
  assert.match(JSON.parse(r.stdout).hookSpecificOutput.additionalContext, /warning step 1/);
});

test('env overrides the config, and --always runs with no config', () => {
  const { root, file } = wiki({ transcript: [assistant(26000)] });
  const quiet = hook(root, { transcript_path: file, session_id: 's', prompt: 'hello' }, ['--always']);
  assert.equal(quiet.stdout.trim(), 'Context size: about 26K tokens.');
  const loud = hook(root, { transcript_path: file, session_id: 's2', prompt: 'hello' }, ['--always'], { CONTEXT_WARN_TOKENS: '20000', CONTEXT_STEP_TOKENS: '5000' });
  assert.match(JSON.parse(loud.stdout).hookSpecificOutput.additionalContext, /warning step 2/);
});

test('the hook never fails on bad input', () => {
  const { root } = wiki({ config: { rules: { on: ['CONTEXT_SIZE'] } } });
  const r = spawnSync('node', [HOOK, '--root', root], { input: 'not json', encoding: 'utf8' });
  assert.equal(r.status, 0);
  assert.equal(r.stdout, '');
});

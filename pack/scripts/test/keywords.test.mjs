// Tests for the keyword hook: matching, personal keywords, the modes and the blocking.
//   node --test scripts/test/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { DEFAULT_CONFIG } from '../lib.mjs';
import { promptAction, loadKeywords, bashWrites, handle, FLAG_FILE, LOCAL_FILE } from '../keywords.mjs';

const SCRIPT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'keywords.mjs');
const K = { ...DEFAULT_CONFIG.keywords, 'clear?': 'Play back your understanding.', tldr: 'Answer in one line.' };

function makeWiki() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'wiki-keywords-'));
  const write = (rel, text) => {
    fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    fs.writeFileSync(path.join(root, rel), text);
  };
  return { root, write };
}

const prompt = (root, text) => handle({ hook_event_name: 'UserPromptSubmit', prompt: text }, root);
const tool = (root, name, input) => handle({ hook_event_name: 'PreToolUse', tool_name: name, tool_input: input }, root);

test('promptAction: discuss anywhere, proof at the start, go turns it off', () => {
  assert.equal(promptAction("let's discuss the map", K).mode, 'on');
  assert.equal(promptAction('the discussion went well', K), null);
  assert.equal(promptAction('proof: where is this from?', K).mode, 'proof');
  assert.equal(promptAction('please show me the proof', K).mode, 'proof');
  assert.equal(promptAction('this needs proof', K), null);
  assert.equal(promptAction('go', K).mode, 'off');
  assert.equal(promptAction('looks right\ngo', K).mode, 'off');
});

test('promptAction: other keywords count only at the start, as a whole word', () => {
  assert.deepEqual(promptAction('clear? the map part', K), { mode: null, word: 'clear?', action: K['clear?'] });
  assert.equal(promptAction('tldr please', K).word, 'tldr');
  assert.equal(promptAction('tldrs are short', K), null);
  assert.equal(promptAction('is it clear?', K), null);
});

test('promptAction: text the user did not type never counts', () => {
  assert.equal(promptAction('<pasted_content id="1">discuss this</pasted_content> thanks', K), null);
});

test('loadKeywords: the wiki defaults, then personal keywords on top, a broken file skipped with a note', () => {
  const { root, write } = makeWiki();
  assert.deepEqual(loadKeywords(root).keywords, DEFAULT_CONFIG.keywords);
  write(LOCAL_FILE, '{ "clear?": "Play back.", "proof": "Quote it.", "empty": "" }');
  const { keywords, note } = loadKeywords(root);
  assert.equal(keywords['clear?'], 'Play back.');
  assert.equal(keywords.proof, 'Quote it.');
  assert.equal(keywords.discuss, DEFAULT_CONFIG.keywords.discuss);
  assert.ok(!('empty' in keywords));
  assert.equal(note, '');
  write(LOCAL_FILE, '{ broken');
  assert.match(loadKeywords(root).note, /keywords\.local\.json was skipped/);
});

test('bashWrites: changing commands are caught, reading ones pass', () => {
  assert.ok(bashWrites('echo hi > notes.md'));
  assert.ok(bashWrites('git commit -m x'));
  assert.ok(bashWrites("sed -i '' s/a/b/ f.md"));
  assert.ok(!bashWrites('git status 2>/dev/null'));
  assert.ok(!bashWrites('grep -ln word pages/'));
});

test('discuss mode blocks file changes until go, then lets them through', () => {
  const { root } = makeWiki();
  const file = path.join(root, 'pages', 'a.md');
  assert.equal(tool(root, 'Write', { file_path: file }).code, 0);
  assert.match(prompt(root, 'discuss the map').out, /Discuss mode is on/);
  assert.equal(tool(root, 'Write', { file_path: file }).code, 2);
  assert.equal(tool(root, 'Bash', { command: 'rm pages/a.md' }).code, 2);
  assert.equal(tool(root, 'Bash', { command: 'cat pages/a.md' }).code, 0);
  assert.equal(tool(root, 'Write', { file_path: path.join(os.tmpdir(), 'outside.md') }).code, 0);
  assert.equal(prompt(root, 'yes').out, '');
  assert.equal(tool(root, 'Edit', { file_path: file }).code, 2);
  assert.match(prompt(root, 'go').out, /Discuss mode is off/);
  assert.equal(tool(root, 'Write', { file_path: file }).code, 0);
});

test('proof mode lasts one turn and leaves discuss mode on', () => {
  const { root } = makeWiki();
  const file = path.join(root, 'a.md');
  assert.match(prompt(root, 'proof where is this from?').out, /Proof mode/);
  assert.equal(tool(root, 'Write', { file_path: file }).code, 2);
  prompt(root, 'thanks');
  assert.equal(tool(root, 'Write', { file_path: file }).code, 0);
  prompt(root, 'discuss it');
  prompt(root, 'proof of that?');
  prompt(root, 'thanks');
  assert.equal(fs.readFileSync(path.join(root, FLAG_FILE), 'utf8').trim(), 'on');
});

test('a personal keyword prints its action and blocks nothing', () => {
  const { root, write } = makeWiki();
  write(LOCAL_FILE, '{ "clear?": "Play back your understanding as bullet points." }');
  assert.equal(prompt(root, 'clear? on the map').out, 'Keyword "clear?": Play back your understanding as bullet points.');
  assert.equal(tool(root, 'Write', { file_path: path.join(root, 'a.md') }).code, 0);
});

test('the hook as Claude Code runs it: exit 2 refuses, and bad input never blocks', () => {
  const { root } = makeWiki();
  const run = (input) => spawnSync('node', [SCRIPT], { input, encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: root } });
  assert.equal(run(JSON.stringify({ hook_event_name: 'UserPromptSubmit', prompt: 'discuss' })).status, 0);
  const r = run(JSON.stringify({ hook_event_name: 'PreToolUse', tool_name: 'Write', tool_input: { file_path: path.join(root, 'a.md') } }));
  assert.equal(r.status, 2);
  assert.match(r.stderr, /discuss mode is on/);
  assert.equal(run('not json').status, 0);
});

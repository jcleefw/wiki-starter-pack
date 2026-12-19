import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, appendFileSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { breakPointLine, sizeLine, stepOf, mentionsCompact, message, safeFacts, run, report, assistantText } from '../../hooks/context-size.mjs';

const asst = (text, tokens = 1000) => JSON.stringify({ type: 'assistant', message: { content: [{ type: 'text', text }], usage: { input_tokens: tokens } } }) + '\n';

test('stepOf: first at 180K, then every 30K', () => {
  assert.equal(stepOf(179999), -1);
  assert.equal(stepOf(180000), 0);
  assert.equal(stepOf(209999), 0);
  assert.equal(stepOf(210000), 1);
  assert.equal(stepOf(270000), 3);
  assert.equal(stepOf(null), -1);
});

test('sizeLine', () => assert.equal(sizeLine(96400), 'Context size: about 96K tokens.'));

test('mentionsCompact and assistantText', () => {
  assert.ok(mentionsCompact('Not safe to compact yet'));
  assert.ok(!mentionsCompact('all done'));
  assert.equal(assistantText(asst('hello') + 'junk\n'), 'hello');
});

test('message: wrap-up first, violation after more than 2 ignored', () => {
  assert.match(message(185000, 0, 0), /Wrap up/);
  assert.doesNotMatch(message(185000, 0, 2), /VIOLATION/);
  assert.match(message(185000, 0, 3), /PERFORMANCE VIOLATION/);
});

test('run: warns once per step, counts ignored, flags third ignore', () => {
  const dir = mkdtempSync(join(tmpdir(), 'ctx-'));
  const tr = join(dir, 't.jsonl');
  const log = join(dir, 'log.jsonl');
  writeFileSync(tr, asst('start'));
  const go = (tokens) => run({ transcript: tr, session: 's1', tokens, size: statSync(tr).size }, log);

  assert.equal(go(170000), 'Context size: about 170K tokens.', 'below 180K: size only');
  assert.match(go(181000), /step 1/);
  assert.equal(go(185000), 'Context size: about 185K tokens.', 'same step warns once');

  appendFileSync(tr, asst('working on the next thing'));       // ignored step 1
  assert.match(go(212000), /step 2.*1 earlier warning was ignored/);
  appendFileSync(tr, asst('Not safe to compact yet'));          // acknowledged step 2
  assert.match(go(242000), /step 3.*1 earlier warning was ignored/);
  appendFileSync(tr, asst('carrying on'));                      // ignored step 3
  const out4 = go(272000);
  assert.match(out4, /step 4/);
  assert.doesNotMatch(out4, /VIOLATION/);                       // only 2 ignored so far
  appendFileSync(tr, asst('more work'));                        // ignored step 4
  assert.match(go(273000), /^PERFORMANCE VIOLATION: 3/);
  assert.equal(go(274000), 'Context size: about 274K tokens.', 'violation is noted once');
  assert.match(report(log), /s1  warned 4  ignored 3  VIOLATION/);
});

test('run: sessions are independent', () => {
  const dir = mkdtempSync(join(tmpdir(), 'ctx-'));
  const tr = join(dir, 't.jsonl');
  const log = join(dir, 'log.jsonl');
  writeFileSync(tr, asst('x'));
  const a = run({ transcript: tr, session: 'a', tokens: 185000, size: 0 }, log);
  const b = run({ transcript: tr, session: 'b', tokens: 185000, size: 0 }, log);
  assert.match(a, /step 1/);
  assert.match(b, /step 1/);
});

test('breakPointLine: only a message starting with "go"', () => {
  assert.match(breakPointLine('go'), /Break point/);
  assert.match(breakPointLine('  Go, then commit'), /status\.md/);
  assert.equal(breakPointLine('going to lunch'), '');
  assert.equal(breakPointLine('yes'), '');
  assert.equal(breakPointLine(undefined), '');
});

test('message: facts are added, and the 280K figure is gone', () => {
  const m = message(185000, 0, 0, 'Checked by the hook: uncommitted changes: no.');
  assert.match(m, /Checked by the hook/);
  assert.doesNotMatch(m, /280K/);
});

test('safeFacts: reports git state, and is empty outside a repo', () => {
  const dir = mkdtempSync(join(tmpdir(), 'facts-'));
  assert.equal(safeFacts(dir), '');
});

test('breakPointLine: reader and contributor keep the handoff uncommitted', () => {
  for (const t of ['reader', 'contributor']) {
    assert.match(breakPointLine('go', t), /status\.md.*stays uncommitted/);
    assert.doesNotMatch(breakPointLine('go', t), /workshop\/decisions/);
  }
  for (const t of ['builder', 'power', undefined]) assert.match(breakPointLine('go', t), /workshop\/decisions/);
});

test('safeFacts: reader and contributor leave out the status.md fact', () => {
  const dir = mkdtempSync(join(tmpdir(), 'facts-'));
  execFileSync('git', ['-C', dir, 'init', '-q']);
  for (const t of ['reader', 'contributor']) {
    const f = safeFacts(dir, t);
    assert.match(f, /status\.md edits stay uncommitted at your level and do not block compaction/);
    assert.doesNotMatch(f, /has uncommitted edits/);
  }
  assert.match(safeFacts(dir, 'builder'), /status\.md has uncommitted edits: no/);
  assert.match(safeFacts(dir), /status\.md has uncommitted edits/);
});

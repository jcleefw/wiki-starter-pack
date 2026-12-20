import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { countedBreaks, logBreaks, readLog, countTable, prTable, newFileLongRows, LOG_FILE } from '../violations.mjs';

function root() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'violations-'));
  fs.mkdirSync(path.join(dir, 'workshop'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'workshop/status.md'), '# Status\n\n| Agreed with the user. | Agent |\n');
  return dir;
}
const said = { code: 'DIARY_SAID', file: 'workshop/status.md', line: 3, msg: 'Row reports a conversation' };

test('violations: an unfixed break counts once until it is fixed', () => {
  const dir = root();
  const files = ['workshop/status.md'];
  logBreaks(dir, countedBreaks(dir, [said], []), files);
  logBreaks(dir, countedBreaks(dir, [said], []), files);
  assert.equal(readLog(dir).length, 1);
  logBreaks(dir, [], files); // fixed
  logBreaks(dir, countedBreaks(dir, [said], []), files); // broken again
  assert.equal(readLog(dir).length, 2);
});

test('violations: a break in a file this run did not check stays open', () => {
  const dir = root();
  logBreaks(dir, countedBreaks(dir, [said], []), ['workshop/status.md']);
  logBreaks(dir, [], ['workshop/decisions.md']);
  logBreaks(dir, countedBreaks(dir, [said], []), ['workshop/status.md']);
  assert.equal(readLog(dir).length, 1);
});

test('violations: only the listed warnings count, and the log holds no line text', () => {
  const dir = root();
  const warnings = [
    { code: 'DECISIONS_LONG', file: 'workshop/decisions.md', msg: '302 / 300 characters: "A row"' },
    { code: 'DECISIONS_MISSING', file: 'workshop/decisions.md', msg: 'no row' },
    { code: 'STATUS_LABEL', file: 'workshop/status.md:3', msg: 'label' },
  ];
  logBreaks(dir, countedBreaks(dir, [], warnings), ['workshop/status.md']);
  assert.deepEqual(countTable(readLog(dir)).map((r) => r.rule), ['DECISIONS_LONG', 'STATUS_LABEL']);
  assert.ok(!fs.readFileSync(path.join(dir, LOG_FILE), 'utf8').includes('Agreed'));
});

test('violations: the PR table lists only rules with breaks, and says so when there are none', () => {
  const dir = root();
  const table = prTable(countedBreaks(dir, [said], []));
  assert.match(table, /^<!-- rule-breaks -->/);
  assert.match(table, /\| DIARY_SAID \| 1 \| workshop\/status.md \|/);
  assert.doesNotMatch(table, /PLAN_COUNT \|/);
  assert.match(table, /Checked 10 rules\. Not checked here: PRIVATE_WORD and MAIN_COMMIT/);
  assert.match(prTable([]), /No rule breaks in this branch\./);
});

test('violations: in a branch that adds the decision file, each long row is a break', () => {
  const dir = root();
  const sh = (args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8' });
  sh(['init', '-q', '-b', 'work']);
  sh(['-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-q', '--allow-empty', '-m', 'base']);
  fs.writeFileSync(path.join(dir, 'workshop/decisions.md'), `| Date | Decision |\n|---|---|\n| 2026-12-20 | ${'x'.repeat(300)} |\n| 2026-12-20 | Short. |\n`);
  sh(['add', 'workshop/decisions.md']);
  assert.deepEqual(newFileLongRows(dir).map((w) => w.code), ['DECISIONS_LONG']);
});

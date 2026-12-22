import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { storyCheck, main } from '../story-check.mjs';

const STORY = (rule, stage = 'decided') => `---\ntitle: T\ntopic: Direction\nstage: ${stage}\ntags: [a]\nrule: ${rule}\nsummary: One line.\n---\n\n# T\n`;
const RULES = '- **A rule.** Story: [a](learnings/a.md). {#A_RULE}\n';
const INDEX = '| `A_RULE` | [a.md](a.md) |\n';

function repo(files) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'story-'));
  const all = { 'AGENTS.md': RULES, 'learnings/README.md': INDEX, 'learnings/a.md': STORY('A_RULE'), ...files };
  for (const [f, text] of Object.entries(all)) {
    if (text === null) continue;
    fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true });
    fs.writeFileSync(path.join(dir, f), text);
  }
  return dir;
}
const codes = (dir) => storyCheck(dir).map((e) => e.code);

test('story-check: a story that agrees with its rule and the index passes', () => {
  assert.deepEqual(codes(repo({})), []);
  assert.equal(main(['--root', repo({})]), 0);
});

test('story-check: a repo with no learnings folder passes', () => {
  assert.deepEqual(storyCheck(fs.mkdtempSync(path.join(os.tmpdir(), 'story-'))), []);
});

test('story-check: a missing front matter key is refused', () => {
  assert.deepEqual(codes(repo({ 'learnings/a.md': STORY('A_RULE').replace('summary: One line.\n', '') })), ['STORY_FRONT_MATTER']);
});

test('story-check: an unknown topic or stage is refused', () => {
  assert.deepEqual(codes(repo({ 'learnings/a.md': STORY('A_RULE').replace('Direction', 'Mood') })), ['STORY_VALUE']);
});

test('story-check: a story missing from the index is refused', () => {
  assert.deepEqual(codes(repo({ 'learnings/README.md': '' })), ['STORY_NOT_INDEXED']);
});

test('story-check: a rule that is not defined anywhere is refused', () => {
  assert.deepEqual(codes(repo({ 'learnings/a.md': STORY('OTHER_RULE') })), ['STORY_RULE_UNKNOWN']);
});

test('story-check: a rule name can be the code a script prints', () => {
  const files = { 'AGENTS.md': '- **A rule.** Story: [a](learnings/a.md).\n', 'scripts/g.mjs': "console.error(`ERROR A_RULE  x`);\n" };
  assert.deepEqual(codes(repo(files)), []);
});

test('story-check: a story no rule links to is refused', () => {
  assert.deepEqual(codes(repo({ 'AGENTS.md': '- **A rule.** {#A_RULE}\n' })), ['STORY_NOT_LINKED']);
});

test('story-check: the rule tag must be on the line that links the story', () => {
  assert.deepEqual(codes(repo({ 'AGENTS.md': '- **A rule.** Story: [a](learnings/a.md).\n- **B.** {#A_RULE}\n' })), ['STORY_RULE_MISMATCH']);
});

test('story-check: a rule that links a story that does not exist is refused', () => {
  assert.deepEqual(codes(repo({ 'AGENTS.md': RULES + '- **B.** Story: [b](learnings/b.md). {#B_RULE}\n' })), ['RULE_STORY_MISSING']);
});

test('story-check: a story that is not decided has rule none', () => {
  assert.deepEqual(codes(repo({ 'learnings/a.md': STORY('A_RULE', 'watching') })), ['STORY_RULE_STAGE']);
  assert.deepEqual(codes(repo({ 'learnings/a.md': STORY('none', 'watching') })), []);
});

test('story-check: a decided story with rule none needs a decision row that links it', () => {
  const files = { 'learnings/a.md': STORY('none'), 'AGENTS.md': '' };
  assert.deepEqual(codes(repo(files)), ['STORY_RULE_STAGE']);
  assert.deepEqual(codes(repo({ ...files, 'workshop/decisions.md': '| d | See learnings/a.md |\n' })), []);
});

test('story-check: a rule that lives in the learnings README counts', () => {
  const files = { 'AGENTS.md': '', 'learnings/README.md': INDEX + '- Rule. Story: [a](a.md). {#A_RULE}\n' };
  assert.deepEqual(codes(repo(files)), []);
});

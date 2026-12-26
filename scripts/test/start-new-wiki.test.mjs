// Tests for the generator: it copies only tracked files and commits on main before the guard is on.
//   node --test scripts/test/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { startNewWiki, PACK } from '../start-new-wiki.mjs';

const sh = (dir, args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8' });
const target = () => path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'new-wiki-')), 'wiki');

test('a new wiki holds the tracked pack files and its first knowledge area', () => {
  const root = startNewWiki({ target: target(), knowledgeArea: 'billing' });
  for (const f of ['AGENTS.md', 'CLAUDE.md', 'README.md', 'wiki.config.json', '.gitignore', '.githooks/pre-commit', '.claude/settings.json', 'scripts/guard.mjs', 'scripts/profile.mjs', 'scripts/lib.mjs', 'scripts/add.mjs', 'rules/redaction.md', '.agents/skills/add/SKILL.md', '.agents/agents/wiki-redaction-agent.md', 'knowledge-areas/billing/knowledge-area.json', 'knowledge-areas/billing/decisions.md', 'knowledge-areas/billing/AGENTS.md', 'knowledge-areas/billing/CLAUDE.md', 'knowledge-areas/billing/sources/.gitkeep', 'knowledge-areas/billing/pages/subjects/.gitkeep', 'knowledge-areas/billing/pages/concepts/.gitkeep', 'knowledge-areas/billing/pages/how-to/.gitkeep', 'PATTERN.md']) {
    assert.ok(fs.existsSync(path.join(root, f)), `${f} is missing`);
  }
});

test('the first commit is on main and the guard is on after it', () => {
  const root = startNewWiki({ target: target(), knowledgeArea: 'billing' });
  assert.equal(sh(root, ['symbolic-ref', '--short', 'HEAD']).trim(), 'main');
  assert.equal(sh(root, ['rev-list', '--count', 'HEAD']).trim(), '1');
  assert.equal(sh(root, ['config', '--get', 'core.hooksPath']).trim(), '.githooks');
  assert.equal(sh(root, ['status', '--porcelain']).trim(), '');
});

test('an untracked file in pack/ does not reach the new wiki', () => {
  const stray = path.join(PACK, 'scratch.local.txt');
  fs.writeFileSync(stray, 'private');
  try {
    const root = startNewWiki({ target: target(), knowledgeArea: 'billing' });
    assert.equal(fs.existsSync(path.join(root, 'scratch.local.txt')), false);
  } finally {
    fs.rmSync(stray);
  }
});

test('a bad name, a folder inside the repo and a non-empty folder are refused', () => {
  assert.throws(() => startNewWiki({ target: target(), knowledgeArea: 'Bad Name' }), /lower case/);
  assert.throws(() => startNewWiki({ target: path.join(PACK, 'inside'), knowledgeArea: 'billing' }), /outside/);
  const t = target();
  fs.mkdirSync(t, { recursive: true });
  fs.writeFileSync(path.join(t, 'x'), '');
  assert.throws(() => startNewWiki({ target: t, knowledgeArea: 'billing' }), /not empty/);
});

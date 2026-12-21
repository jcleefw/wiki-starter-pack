#!/usr/bin/env node
// The commit guard. .githooks/pre-commit runs it before every commit, so a hand
// commit that skips the add or ingest step is still checked.
//
//   node scripts/guard.mjs           check the staged files: exit 1 blocks the commit
//   node scripts/guard.mjs install   point this clone's git hooks at .githooks/
//   node scripts/guard.mjs hint      for the session-start hook: one line when the guard is off in this clone
//
// It refuses:
//   BRANCH_MAIN          a commit on main or master. Changes reach main by pull request.
//   PAGE_OUTSIDE_INGEST  a staged page, index.md, log.md or ingested.json while no ingest
//                        of that knowledge area runs. Only the running ingest writes pages.
//                        A .gitkeep under pages/ is allowed, so a knowledge area added by hand keeps its folders.
//   SOURCE_PATTERN       a staged source that still holds a format the add patterns remove.
//   READER_COMMIT        any commit while USER_TYPE in the profile is reader. A missing profile does not block.
//   MAP_STALE            a path in AGENTS.md that does not exist, on every commit.
//   and any check.mjs problem in a staged file. A check.mjs warning is printed and does not refuse.
//
// It reads the files on disk. Stage the whole file, or it may check a different version.
// `git commit --no-verify` skips it: a Builder's escape, never a routine step.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_ROOT, git, toPosix } from './lib.mjs';
import { redact, KEEP_FILE } from './add.mjs';
import { checkWiki, checkMap } from './check.mjs';
import { readProfile } from './profile.mjs';
import { logViolations } from './violations.mjs';
import { LOCK_FILE, STATE_FILE } from './ingest.mjs';

export const HOOKS_DIR = '.githooks';
const MAIN_BRANCHES = ['main', 'master'];

// knowledge-areas/<knowledge-area>/<rest> -> { knowledgeArea, rest }, or null for a file outside the knowledge areas.
function inKnowledgeArea(file) {
  const m = file.match(/^knowledge-areas\/([^/]+)\/(.+)$/);
  return m ? { knowledgeArea: m[1], rest: m[2] } : null;
}

const ingestOwned = (rest) => (rest.startsWith('pages/') && path.posix.basename(rest) !== KEEP_FILE) || ['index.md', 'log.md', STATE_FILE].includes(rest);

function isText(file) {
  const buf = fs.readFileSync(file);
  return !buf.subarray(0, 8000).includes(0);
}

// The problems in a set of staged files. branch is the current branch, or '' when detached.
export function guardFindings({ root = DEFAULT_ROOT, staged, branch }) {
  const out = [];
  const add = (code, file, line, message) => out.push({ code, file, line, message });
  if (MAIN_BRANCHES.includes(branch)) add('BRANCH_MAIN', '', 0, `commits on ${branch} are refused: create a branch and open a pull request`);
  if (readProfile(root).USER_TYPE === 'reader') add('READER_COMMIT', '', 0, 'a reader commits nothing: keep the change local, or ask a maintainer');
  out.push(...checkMap(root));

  const knowledgeAreas = new Set();
  for (const file of staged) {
    const where = inKnowledgeArea(file);
    if (!where) continue;
    knowledgeAreas.add(where.knowledgeArea);
    const full = path.join(root, file);
    if (ingestOwned(where.rest) && !fs.existsSync(path.join(root, 'knowledge-areas', where.knowledgeArea, LOCK_FILE))) {
      add('PAGE_OUTSIDE_INGEST', file, 0, `only a running ingest commits this file: run the ingest step for knowledge area "${where.knowledgeArea}"`);
    }
    if (where.rest.startsWith('sources/') && fs.existsSync(full) && isText(full)) {
      for (const hit of redact(fs.readFileSync(full, 'utf8')).hits) {
        add('SOURCE_PATTERN', file, hit.line, `holds a ${hit.kind}: add the source with the add step, which removes it`);
      }
    }
  }

  const stagedSet = new Set(staged);
  for (const knowledgeArea of [...knowledgeAreas].filter((s) => fs.existsSync(path.join(root, 'knowledge-areas', s, 'knowledge-area.json')))) {
    for (const f of checkWiki({ root, knowledgeArea })) if (stagedSet.has(f.file)) out.push(f);
  }
  return out;
}

function stagedFiles(root) {
  return git(root, ['diff', '--cached', '--name-only', '--diff-filter=ACMR', '-z']).split('\0').filter(Boolean).map(toPosix);
}

function currentBranch(root) {
  try {
    return git(root, ['symbolic-ref', '--short', '-q', 'HEAD']).trim();
  } catch {
    return '';
  }
}

function main() {
  const argv = process.argv.slice(2);
  const ri = argv.indexOf('--root');
  const root = ri >= 0 ? path.resolve(argv.splice(ri, 2)[1]) : DEFAULT_ROOT;
  const [cmd] = argv;
  try {
    if (cmd === 'install') {
      git(root, ['config', 'core.hooksPath', HOOKS_DIR]);
      console.log(`guard: git hooks now run from ${HOOKS_DIR}/ in this clone.`);
      return;
    }
    if (cmd === 'hint') {
      let on = false;
      try { on = git(root, ['config', '--get', 'core.hooksPath']).trim() === HOOKS_DIR; } catch { /* not set */ }
      if (!on) console.log('The commit guard is off in this clone. Tell the user, and suggest running: node scripts/guard.mjs install');
      return;
    }
    if (cmd) {
      console.error('usage: guard.mjs [install | hint] [--root <wiki>]');
      process.exitCode = 1;
      return;
    }
    const findings = guardFindings({ root, staged: stagedFiles(root), branch: currentBranch(root) });
    logViolations(root, findings, 'guard');
    for (const f of findings) console.error(`${f.warn ? 'warning ' : ''}${f.code}  ${f.file}${f.line ? `:${f.line}` : ''}  ${f.message}`);
    if (findings.some((f) => !f.warn)) {
      console.error('guard: commit refused.');
      process.exitCode = 1;
    }
  } catch (e) {
    if (!e.userFacing) throw e;
    console.error(`guard: ${e.message}`);
    process.exitCode = 1;
  }
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) main();

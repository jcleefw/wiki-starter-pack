#!/usr/bin/env node
// The commit guard. .githooks/pre-commit runs it before every commit.
//   node scripts/guard.mjs           check the commit: exit 1 refuses it
//   node scripts/guard.mjs install   point this clone's git hooks at .githooks/
//   node scripts/guard.mjs hint      for the session-start hook: one line when the guard is off in this clone
// Options: --root <wiki>
// It refuses:
//   BRANCH_MAIN     a commit on main or master. Changes reach main by pull request.
//   READER_COMMIT   any commit while USER_TYPE in the profile is reader. A missing profile does not refuse.
//   RULES_OPTIONS   rules.on in wiki.config.json turns on options that clash, misses one an option builds on,
//                   or names an option no rules file offers. See scripts/rules.mjs.
//   PEOPLE_CONTACT  people.md holds an email or a run of 5 or more digits, such as a phone or an ID. See scripts/people.mjs.
// It also prints a WARN line, never a refusal, for each line of status.md that looks finished (STATUS_TRIM)
// or names something with no meaning on the line (STATUS_LABEL). See scripts/status-trim.mjs.
// `git commit --no-verify` skips it: a builder's escape, never a routine step.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_ROOT, git } from './lib.mjs';
import { readProfile } from './profile.mjs';
import { rulesProblems } from './rules.mjs';
import { peopleContactProblems } from './people.mjs';
import { statusTrim, statusLabels } from './status-trim.mjs';

export const HOOKS_DIR = '.githooks';
export const MAIN_BRANCHES = ['main', 'master'];

// The problems with a commit. branch is the current branch, or '' when HEAD is detached.
export function guardFindings({ root = DEFAULT_ROOT, branch }) {
  const out = [];
  if (MAIN_BRANCHES.includes(branch)) {
    out.push({ code: 'BRANCH_MAIN', message: `commits on ${branch} are refused: run git switch -c <name>, commit there and open a pull request` });
  }
  if (readProfile(root).USER_TYPE === 'reader') {
    out.push({ code: 'READER_COMMIT', message: 'a reader commits nothing: keep the change local, or ask a maintainer' });
  }
  for (const message of rulesProblems(root)) out.push({ code: 'RULES_OPTIONS', message });
  for (const message of peopleContactProblems(root)) out.push({ code: 'PEOPLE_CONTACT', message });
  return out;
}

// Warnings never refuse a commit. A wiki with no status.md gets none.
export function guardWarnings({ root = DEFAULT_ROOT } = {}) {
  const out = [];
  try {
    for (const f of statusTrim(root)) out.push({ code: 'STATUS_TRIM', message: `${f.file}:${f.line} ${f.reason}: ${f.text.slice(0, 80)}` });
    for (const f of statusLabels(root)) out.push({ code: 'STATUS_LABEL', message: `${f.file}:${f.line} ${f.reason}: ${f.text.slice(0, 80)}` });
  } catch { /* no status.md */ }
  return out;
}

export function currentBranch(root) {
  try {
    return git(root, ['symbolic-ref', '--short', '-q', 'HEAD']).trim();
  } catch {
    return '';
  }
}

export function isOn(root) {
  try { return git(root, ['config', '--get', 'core.hooksPath']).trim() === HOOKS_DIR; } catch { return false; }
}

export function main(argv) {
  const args = [...argv];
  const ri = args.indexOf('--root');
  const root = ri >= 0 ? path.resolve(args.splice(ri, 2)[1]) : DEFAULT_ROOT;
  const [cmd] = args;
  try {
    if (cmd === 'install') {
      git(root, ['config', 'core.hooksPath', HOOKS_DIR]);
      console.log(`guard: git hooks now run from ${HOOKS_DIR}/ in this clone.`);
      return 0;
    }
    if (cmd === 'hint') {
      if (!isOn(root)) console.log('The commit guard is off in this clone. Tell the user, and suggest running: node scripts/guard.mjs install');
      return 0;
    }
    if (cmd) {
      console.error('usage: guard.mjs [install | hint] [--root <wiki>]');
      return 2;
    }
    for (const w of guardWarnings({ root })) console.error(`WARN ${w.code}  ${w.message}`);
    const findings = guardFindings({ root, branch: currentBranch(root) });
    for (const f of findings) console.error(`${f.code}  ${f.message}`);
    if (findings.length) console.error('guard: commit refused.');
    return findings.length ? 1 : 0;
  } catch (e) {
    if (!e.userFacing) throw e;
    console.error(`guard: ${e.message}`);
    return 1;
  }
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) {
  process.exitCode = main(process.argv.slice(2));
}

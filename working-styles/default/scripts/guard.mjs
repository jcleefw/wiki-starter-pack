#!/usr/bin/env node
// Guard: lint the files staged for a commit, so hand edits that skip the skills are still checked.
// Run by .githooks/pre-commit. It also refuses any commit made on main.
//   node working-styles/default/scripts/guard.mjs            check the staged files (exit 1 blocks the commit; a WARN line never blocks)
//   node working-styles/default/scripts/guard.mjs install    point this clone's Git hooks at .githooks/
// Options: --root <workspace>
// Lint reads the files on disk. Stage the whole file, or the check may see a different version.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import { DEFAULT_ROOT, git, gitLines } from './lib.mjs';
import { isPlanFile, planCheck } from './plan-check.mjs';
import { decisionsCheck, orderErrors, STATUS_FILE } from './decisions-check.mjs';
import { statusTrim, statusLabels } from './status-trim.mjs';
import { readProfile } from './profile.mjs';
import { diaryRows } from './diary-check.mjs';
import { stagedRuleIdErrors } from './rule-ids.mjs';
import { countedBreaks, logBreaks } from './violations.mjs';

export const HOOKS_DIR = '.githooks';
// Private words that must never reach this public repo (client names, people), one per line. Git-ignored.
export const BLOCKLIST_FILE = '.agents/blocklist.local.txt';

// One word or phrase per line. A line starting with # is a comment. A missing file means no words.
export function readWords(root, file) {
  try {
    return fs.readFileSync(path.join(root, file), 'utf8').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
  } catch { return []; }
}

// The blocklist plus the USER_NAME from the private profile. Reason: the repo is public, and nothing in it is named for a person.
export function readBlocklist(root) {
  const name = readProfile(root).USER_NAME;
  return [...readWords(root, BLOCKLIST_FILE), ...(name ? [name] : [])];
}

// A staged file whose path or text holds a blocked word, as a whole word, any case. The message never repeats the word.
export function blocklistHits(root, files, words = readBlocklist(root)) {
  if (!words.length) return [];
  const esc = (w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`\\b(?:${words.map(esc).join('|')})\\b`, 'i');
  const out = [];
  for (const f of files) {
    if (re.test(f)) {
      out.push({ code: 'PRIVATE_WORD', file: f, line: 0, msg: `has a path with a word from ${BLOCKLIST_FILE} or the profile's USER_NAME. This repo is public: rename it.` });
      continue;
    }
    let text;
    try { text = fs.readFileSync(path.join(root, f), 'utf8'); } catch { continue; }
    const i = text.split('\n').findIndex((l) => re.test(l));
    if (i !== -1) out.push({ code: 'PRIVATE_WORD', file: f, line: i + 1, msg: `holds a word from ${BLOCKLIST_FILE} or the profile's USER_NAME. This repo is public: rename it.` });
  }
  return out;
}
// Benchmark-shaped words (a domain or a source tool) that pack files must not use, one per line. Public, committed.
// It lives in workshop/, which the check skips, so the list never flags itself.
export const BENCHMARK_WORDS_FILE = 'workshop/benchmark-words.txt';
// Only the files that ship or that a teammate could copy are checked. workshop/ discusses the benchmark on purpose.
export const BENCHMARK_DIRS = ['pack/', 'catalog/', 'working-styles/'];

// A staged pack file that holds a benchmark word, as a whole word, any case. The word is public, so the message names it.
export function benchmarkHits(root, files, words = readWords(root, BENCHMARK_WORDS_FILE)) {
  if (!words.length) return [];
  const esc = (w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`\\b(?:${words.map(esc).join('|')})\\b`, 'i');
  const out = [];
  for (const f of files.filter((f) => BENCHMARK_DIRS.some((d) => f.startsWith(d)))) {
    let text;
    try { text = fs.readFileSync(path.join(root, f), 'utf8'); } catch { continue; }
    text.split('\n').forEach((l, i) => {
      const m = l.match(re);
      if (m) out.push({ code: 'BENCHMARK_WORD', file: f, line: i + 1, msg: `uses "${m[0]}", a word from the benchmark's domain or source tool. Pack files assume neither: name the generic concept (see pack/PATTERN.md).` });
    });
  }
  return out;
}

// Nobody commits on these branches. Work happens on a branch and reaches main through a pull request.
export const PROTECTED_BRANCHES = ['main', 'master'];

// The branch HEAD is on, or '' when HEAD is detached (a rebase in progress, for example).
export function currentBranch(root) {
  try { return git(root, ['symbolic-ref', '--short', 'HEAD']).trim(); } catch { return ''; }
}

// Added, copied, modified or renamed files in the index. Deleted files have nothing to check.
export function stagedFiles(root) {
  return gitLines(root, ['diff', '--cached', '--name-only', '--diff-filter=ACMR']);
}

// The workshop checks: counts in plans, decision rows out of date order and diary rows in status or decisions block, decision and status checks warn.
export function guard({ root = DEFAULT_ROOT, files } = {}) {
  root = path.resolve(root);
  const staged = files ?? stagedFiles(root);
  const errors = [...blocklistHits(root, staged), ...benchmarkHits(root, staged)];
  const plans = staged.filter(isPlanFile);
  if (plans.length) errors.push(...planCheck(plans, root));
  errors.push(...orderErrors(staged, root));
  errors.push(...diaryRows(staged, root));
  errors.push(...stagedRuleIdErrors(staged, root));
  // Warnings print but never block the commit.
  const warnings = decisionsCheck(staged, root);
  try {
    for (const f of statusTrim(root)) warnings.push({ code: 'STATUS_TRIM', file: `${f.file}:${f.line}`, msg: `${f.reason}: ${f.text.slice(0, 80)}` });
    for (const f of statusLabels(root)) warnings.push({ code: 'STATUS_LABEL', file: `${f.file}:${f.line}`, msg: `${f.reason}: ${f.text.slice(0, 80)}` });
  } catch { /* no status.md yet */ }
  return { errors, warnings, checked: staged.length, files: staged };
}

// Adds the counted breaks to the local violation log. A log failure never blocks the commit.
function logRun(root, errors, warnings, files) {
  try { logBreaks(root, countedBreaks(root, errors, warnings), [...files, STATUS_FILE]); } catch { /* the log is a record, not a gate */ }
}

export function install(root = DEFAULT_ROOT) {
  git(path.resolve(root), ['config', 'core.hooksPath', HOOKS_DIR]);
}

export function main(argv) {
  let root = DEFAULT_ROOT;
  let cmd = 'check';
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--root') root = argv[++i];
    else if (a === 'install') cmd = 'install';
    else {
      console.error('Usage: guard.mjs [install] [--root <workspace>]');
      return 2;
    }
  }
  if (cmd === 'install') {
    install(root);
    console.log(`Git hooks now run from ${HOOKS_DIR}/ in this clone.`);
    return 0;
  }
  const branch = currentBranch(path.resolve(root));
  if (PROTECTED_BRANCHES.includes(branch)) {
    logRun(path.resolve(root), [{ code: 'MAIN_COMMIT', file: '' }], [], []);
    console.error(`ERROR MAIN_COMMIT  You are on ${branch}. Nobody commits there.`);
    console.error(`Make a branch and commit again: git switch -c <name>. Then open a pull request.`);
    return 1;
  }
  const { errors, warnings, files } = guard({ root });
  logRun(path.resolve(root), errors, warnings, files);
  for (const w of warnings) console.error(`WARN ${w.code} ${w.file}  ${w.msg}`);
  if (!errors.length) return 0;
  for (const e of errors) console.error(`ERROR ${e.code} ${e.line ? `${e.file}:${e.line}` : e.file}  ${e.msg}`);
  console.error(`\nCommit blocked: ${errors.length} lint error(s) in the staged files. Fix them, stage again, then commit.`);
  return 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main(process.argv.slice(2));
}

#!/usr/bin/env node
// Guard: check the files staged for a commit. Run by .githooks/pre-commit.
//   node scripts/guard.mjs            check the staged files (exit 1 blocks the commit)
//   node scripts/guard.mjs install    point this clone's Git hooks at .githooks/
// Options: --root <workspace>
// It refuses a commit on main, a staged file whose path or text holds a private word, and a story out of step with its rule (story-check.mjs).
// It also prints a WARN line, never a block, for each line of workshop/status.md that looks finished or unexplained (STATUS_TRIM, STATUS_LABEL),
// and for each Next row with more than one sentence (STATUS_ROW).
// The check reads the files on disk. Stage the whole file, or the check may see a different version.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import { DEFAULT_ROOT, git, gitLines } from './lib.mjs';
import { readProfile } from './profile.mjs';
import { storyCheck, STORY_DIR, RULE_FILES } from './story-check.mjs';
import { statusTrim, statusLabels, statusRows } from '../workshop/scripts/status-trim.mjs';

export const HOOKS_DIR = '.githooks';
// Private words that must never reach this public repo (client names, people), one per line. Git-ignored.
export const BLOCKLIST_FILE = '.agents/blocklist.local.txt';

// One word or phrase per line. A line starting with # is a comment. A missing file means no words.
export function readWords(root, file) {
  try {
    return fs.readFileSync(path.join(root, file), 'utf8').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
  } catch { return []; }
}

// The blocklist plus the USER_NAME from the private profile. A skipped name adds nothing.
// Reason: the repo is public, and nothing in it is named for a person.
export function readBlocklist(root) {
  const name = readProfile(root).USER_NAME;
  return [...readWords(root, BLOCKLIST_FILE), ...(name && name !== 'skipped' ? [name] : [])];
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

export function guard({ root = DEFAULT_ROOT, files } = {}) {
  root = path.resolve(root);
  const staged = files ?? stagedFiles(root);
  const errors = blocklistHits(root, staged);
  // The story check reads the whole set, so it runs only when a story or a rule file is staged.
  if (staged.some((f) => f.startsWith(`${STORY_DIR}/`) || RULE_FILES.includes(f))) errors.push(...storyCheck(root));
  // Warnings print but never block the commit. A status.md that is missing adds none.
  const warnings = [];
  try {
    for (const f of statusTrim(root)) warnings.push({ code: 'STATUS_TRIM', file: `${f.file}:${f.line}`, msg: `${f.reason}: ${f.text.slice(0, 80)}` });
    for (const f of statusLabels(root)) warnings.push({ code: 'STATUS_LABEL', file: `${f.file}:${f.line}`, msg: `${f.reason}: ${f.text.slice(0, 80)}` });
    for (const f of statusRows(root)) warnings.push({ code: 'STATUS_ROW', file: `${f.file}:${f.line}`, msg: `${f.reason}: ${f.text.slice(0, 80)}` });
  } catch { /* no status.md here */ }
  return { errors, warnings, checked: staged.length };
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
    console.error(`ERROR NO_MAIN_COMMIT  You are on ${branch}. Nobody commits there.`);
    console.error(`Make a branch and commit again: git switch -c <name>. Then open a pull request.`);
    return 1;
  }
  const { errors, warnings } = guard({ root });
  for (const w of warnings) console.error(`WARN ${w.code} ${w.file}  ${w.msg}`);
  if (!errors.length) return 0;
  for (const e of errors) console.error(`ERROR ${e.code} ${e.line ? `${e.file}:${e.line}` : e.file}  ${e.msg}`);
  console.error(`\nCommit blocked: ${errors.length} error(s) in the staged files. Fix them, stage again, then commit.`);
  return 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main(process.argv.slice(2));
}

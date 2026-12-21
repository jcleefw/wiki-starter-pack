#!/usr/bin/env node
// UserPromptSubmit, on every message:
//   1. Turns on the pre-commit guard in a clone that has not, by setting core.hooksPath to .githooks.
//      Reason: Git never runs a repo's committed hooks by itself, and nothing reminds a teammate to run `guard.mjs install`.
//   2. While the private profile is incomplete, reminds the agent to ask the next start-up question first.
//      Silent once all keys are answered. Reason: the guard blocks USER_NAME only if the profile holds it.
// A failure here prints nothing and never blocks the prompt.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_ROOT, git } from '../scripts/lib.mjs';
import { KEYS, missingKeys, readProfile } from '../scripts/profile.mjs';
import { HOOKS_DIR } from '../scripts/guard.mjs';

// Sets core.hooksPath when it is unset and the repo has a hooks folder. Returns true when it set it.
export function ensureHooksPath(root) {
  if (!fs.existsSync(path.join(root, HOOKS_DIR))) return false;
  let current = '';
  try { current = git(root, ['config', 'core.hooksPath']).trim(); } catch { /* unset: git exits 1 */ }
  if (current) return false;
  git(root, ['config', 'core.hooksPath', HOOKS_DIR]);
  return true;
}

// The reminder for the first missing key, or '' when the profile is complete.
export function profileReminder(root) {
  const missing = missingKeys(readProfile(root));
  if (!missing.length) return '';
  const [key] = missing;
  return (
    `Start-up question pending. Before doing the user's request, ask this one question first, with a recommendation: ${key} (${KEYS[key].hint}). ` +
    `If the user's message is the answer, save it with \`node working-styles/default/scripts/profile.mjs set ${key} <value>\` and ask the next missing key (${missing.slice(1).join(', ') || 'none left'}). ` +
    `"skip" saves \`skipped\`. When none is left, do the user's original request.`
  );
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    if (ensureHooksPath(DEFAULT_ROOT)) console.log(`The pre-commit guard was off in this clone. It is now on: core.hooksPath is ${HOOKS_DIR}.`);
  } catch { /* never block the prompt */ }
  try {
    const text = profileReminder(DEFAULT_ROOT);
    if (text) console.log(text);
  } catch { /* never block the prompt */ }
}

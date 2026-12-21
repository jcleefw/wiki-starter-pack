#!/usr/bin/env node
// Rule IDs: a rule with no check ends with its ID, such as {#ONE_QUESTION}. A rule with a check is named by the code its check prints.
//   rule-ids.mjs [--root <workspace>]   list every ID with its file and line
// The guard refuses, for a staged rule file:
//   RULE_ID_BAD   an ID that is not upper case letters, digits and _
//   RULE_ID_DUP   an ID used by two rules in the workshop's rule files
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { DEFAULT_ROOT, readText } from './lib.mjs';

export const RULE_FILES = ['AGENTS.md', 'working-styles/default/AGENTS.md'];
const TAG = /\{#([^}]*)\}/g;
export const ID_FORM = /^[A-Z][A-Z0-9_]*$/;

// Every tag in the rule files: { id, file, line }.
export function ruleIds(root = DEFAULT_ROOT, files = RULE_FILES) {
  const out = [];
  for (const file of files) {
    const abs = path.join(root, file);
    if (!fs.existsSync(abs)) continue;
    readText(abs).split('\n').forEach((text, i) => {
      for (const [, id] of text.replace(/`[^`]*`/g, "").matchAll(TAG)) out.push({ id, file, line: i + 1 });
    });
  }
  return out;
}

// Errors for a malformed or repeated ID: { code, file, line, msg }.
export function ruleIdErrors(ids) {
  const errors = [];
  const seen = new Map();
  for (const r of ids) {
    if (!ID_FORM.test(r.id)) errors.push({ code: 'RULE_ID_BAD', file: r.file, line: r.line, msg: `"${r.id}" is not an ID: use upper case letters, digits and _` });
    else if (seen.has(r.id)) errors.push({ code: 'RULE_ID_DUP', file: r.file, line: r.line, msg: `${r.id} is already the ID of ${seen.get(r.id)}: give this rule its own ID` });
    else seen.set(r.id, `${r.file}:${r.line}`);
  }
  return errors;
}

// The guard runs this when a rule file is staged.
export function stagedRuleIdErrors(staged, root = DEFAULT_ROOT) {
  return staged.some((f) => RULE_FILES.includes(f)) ? ruleIdErrors(ruleIds(root)) : [];
}

export function main(argv) {
  let root = DEFAULT_ROOT;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--root') root = path.resolve(argv[++i]);
    else { console.error('Usage: rule-ids.mjs [--root <workspace>]'); return 2; }
  }
  const ids = ruleIds(root);
  for (const r of ids) console.log(`${r.id}  ${r.file}:${r.line}`);
  const errors = ruleIdErrors(ids);
  for (const e of errors) console.error(`ERROR ${e.code} ${e.file}:${e.line}  ${e.msg}`);
  return errors.length ? 1 : 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main(process.argv.slice(2));
}

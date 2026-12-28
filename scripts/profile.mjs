#!/usr/bin/env node
// The user's private profile: answers to the start-up questions, kept in .agents/profile.local.env (Git-ignored).
//   profile.mjs show                 print the answers, one KEY=value per line
//   profile.mjs missing              print the keys not answered yet (a "skipped" key counts as answered)
//   profile.mjs set <KEY> <value>    validate and save one answer ("skip" saves "skipped", and USER_TYPE takes 1 to 3 for its roles)
//   profile.mjs --root <workspace>   works with every command, for tests
// Keys: USER_TYPE (the user's role, one of ROLES), USER_NAME (free text), which the guard blocks in committed files, and TIMEZONE (an IANA zone name).
// Records name a person by role, never by name, so the profile holds the role. Each later part adds the key it needs.
// Exit code: 0 = ok, 1 = refused, 2 = bad arguments.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_ROOT } from './lib.mjs';

export const PROFILE_FILE = '.agents/profile.local.env';
export const ROLES = ['reader', 'maintainer', 'builder'];

export const KEYS = {
  // A number picks a role from the list, so nobody has to type the word. The word still works.
  USER_TYPE: {
    normalize: (v) => (/^\d+$/.test(v) ? ROLES[Number(v) - 1] ?? v : v),
    check: (v) => ROLES.includes(v),
    hint: `a number: ${ROLES.map((r, i) => `${i + 1} for ${r}`).join(', ')}`,
  },
  USER_NAME: { check: (v) => v.length > 0 && v.length < 60 && !/[\n=]/.test(v), hint: 'ask "How shall I call you?"; write the name as the user gives it' },
  // A zone name such as Australia/Sydney. Intl rejects a name it does not know.
  TIMEZONE: {
    check: (v) => { try { new Intl.DateTimeFormat('en', { timeZone: v }); return true; } catch { return false; } },
    hint: `a zone name such as Australia/Sydney, the zone of the user's clock. Suggest ${Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'}, this machine's`,
  },
};

export function parseProfile(text) {
  const out = {};
  for (const line of String(text ?? '').split('\n')) {
    const m = /^([A-Z_]+)=(.*)$/.exec(line.trim());
    if (m) out[m[1]] = m[2].trim();
  }
  return out;
}

export function readProfile(root = DEFAULT_ROOT) {
  try {
    return parseProfile(fs.readFileSync(path.join(root, PROFILE_FILE), 'utf8'));
  } catch {
    return {};
  }
}

export const missingKeys = (profile) => Object.keys(KEYS).filter((k) => !(k in profile));

// Saves one answer. Keys this script does not know yet stay in the file, so an older profile keeps its answers.
export function setAnswer(root, key, value) {
  if (!(key in KEYS)) return { ok: false, error: `unknown key ${key}. Keys: ${Object.keys(KEYS).join(', ')}` };
  const v = value.trim();
  const saved = v === 'skip' ? 'skipped' : (KEYS[key].normalize?.(v) ?? v);
  if (saved !== 'skipped' && !KEYS[key].check(saved)) return { ok: false, error: `${key} must be ${KEYS[key].hint}` };
  const profile = { ...readProfile(root), [key]: saved };
  const body = Object.entries(profile).map(([k, val]) => `${k}=${val}`).join('\n');
  const file = path.join(root, PROFILE_FILE);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `# Private. Git-ignored. Written by scripts/profile.mjs.\n${body}\n`);
  return { ok: true };
}

function main() {
  const argv = process.argv.slice(2);
  const ri = argv.indexOf('--root');
  const root = ri >= 0 ? argv.splice(ri, 2)[1] : DEFAULT_ROOT;
  const [cmd, key, ...rest] = argv;
  if (cmd === 'show') {
    for (const [k, v] of Object.entries(readProfile(root))) console.log(`${k}=${v}`);
  } else if (cmd === 'missing') {
    console.log(missingKeys(readProfile(root)).join('\n'));
  } else if (cmd === 'set' && key && rest.length) {
    const r = setAnswer(root, key, rest.join(' '));
    if (!r.ok) {
      console.error(`REFUSED: ${r.error}`);
      process.exit(1);
    }
    console.log(`Saved ${key}.`);
  } else {
    console.error('usage: profile.mjs show | missing | set <KEY> <value>');
    process.exit(2);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();

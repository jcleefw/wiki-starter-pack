#!/usr/bin/env node
// Each person's private start-up answer, kept in .agents/profile.local.env, which Git ignores.
//   node scripts/profile.mjs show                print the answers, one KEY=value per line
//   node scripts/profile.mjs missing             print the keys not answered yet
//   node scripts/profile.mjs set <KEY> <value>   check and save one answer
//   node scripts/profile.mjs hook                for the prompt hook: the question to ask, or nothing
// Keys: USER_TYPE, the person's role (a number picks a role from the list), and TIMEZONE, the zone of the person's clock, which `add` uses for time stamps. Other keys in the file are kept as they are.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_ROOT } from './lib.mjs';

export const PROFILE_FILE = '.agents/profile.local.env';
export const ROLES = ['reader', 'maintainer', 'builder'];

export const KEYS = {
  USER_TYPE: {
    normalize: (v) => (/^\d+$/.test(v) ? ROLES[Number(v) - 1] ?? v : v),
    check: (v) => ROLES.includes(v),
    hint: `a number: ${ROLES.map((r, i) => `${i + 1} for ${r}`).join(', ')}`,
  },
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

// Saves one answer. Returns { ok } or { ok: false, error }.
export function setAnswer(root, key, value) {
  if (!(key in KEYS)) return { ok: false, error: `unknown key ${key}. Keys: ${Object.keys(KEYS).join(', ')}` };
  const v = String(value).trim();
  const saved = KEYS[key].normalize?.(v) ?? v;
  if (!KEYS[key].check(saved)) return { ok: false, error: `${key} must be ${KEYS[key].hint}` };
  const profile = { ...readProfile(root), [key]: saved };
  const body = Object.entries(profile).map(([k, val]) => `${k}=${val}`).join('\n');
  const file = path.join(root, PROFILE_FILE);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `# Private. Git-ignored. Written by scripts/profile.mjs.\n${body}\n`);
  return { ok: true };
}

// The reminder the prompt hook adds to every message while the answer is missing, or '' when it is there.
export function pendingQuestion(profile) {
  const [key] = missingKeys(profile);
  if (!key) return '';
  return `Start-up question pending. Before the user's request, ask this one question, with a suggestion: ${key} (${KEYS[key].hint}). `
    + `If the user's message is the answer, save it with \`node scripts/profile.mjs set ${key} <value>\`, then do the original request.`;
}

function main() {
  const argv = process.argv.slice(2);
  const ri = argv.indexOf('--root');
  const root = ri >= 0 ? path.resolve(argv.splice(ri, 2)[1]) : DEFAULT_ROOT;
  const [cmd, key, ...rest] = argv;
  if (cmd === 'hook') {
    try { // A hook never blocks a prompt.
      const text = pendingQuestion(readProfile(root));
      if (text) console.log(text);
    } catch { /* stay silent */ }
  } else if (cmd === 'show') {
    for (const [k, v] of Object.entries(readProfile(root))) console.log(`${k}=${v}`);
  } else if (cmd === 'missing') {
    console.log(missingKeys(readProfile(root)).join('\n'));
  } else if (cmd === 'set' && key && rest.length) {
    const r = setAnswer(root, key, rest.join(' '));
    if (!r.ok) {
      console.error(`profile: ${r.error}`);
      process.exit(1);
    }
    console.log(`Saved ${key}.`);
  } else {
    console.error('usage: profile.mjs show | missing | set <KEY> <value> | hook');
    process.exit(2);
  }
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) main();

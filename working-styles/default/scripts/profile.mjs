#!/usr/bin/env node
// The user's private profile: answers to the start-up questions, kept in .agents/profile.local.env (Git-ignored).
//   profile.mjs show                 print the answers, one KEY=value per line
//   profile.mjs missing              print the keys not answered yet (a "skipped" key counts as answered)
//   profile.mjs set <KEY> <value>    validate and save one answer ("skip" saves "skipped")
//   profile.mjs --root <workspace>   works with every command, for tests
// Keys: TIMEZONE (an IANA name), USER_TYPE (reader | contributor | power | builder), USER_NAME (free text),
// KEYWORDS (the keyword table: the user acknowledges it, saved as "seen"). Every user type is asked it, a reader too.
// Exit code: 0 = ok, 1 = refused, 2 = bad arguments.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_ROOT, loadConfig } from './lib.mjs';

const keywordTable = loadConfig(DEFAULT_ROOT).keywords.map((k) => `${k.word} = ${k.meaning}`).join('. ');

export const PROFILE_FILE = '.agents/profile.local.env';
export const KEYS = {
  TIMEZONE: { check: (v) => isZone(v), hint: 'an IANA time zone name, for example Australia/Sydney or Asia/Kuala_Lumpur' },
  USER_TYPE: { check: (v) => ['reader', 'contributor', 'power', 'builder'].includes(v), hint: 'reader, contributor, power or builder' },
  USER_NAME: { check: (v) => v.length > 0 && v.length < 60 && !/[\n=]/.test(v), hint: 'ask "How shall I call you?"; write the name as in the Name column of project/guides/people.md when it is there' },
  KEYWORDS: {
    check: (v) => v.toLowerCase() === 'seen',
    hint: `show a table of the keywords, first one first: ${keywordTable}. Then ask: "Say ok when you have read them." Do not make the user pick a keyword. Any acknowledgement saves seen`,
  },
};

export function isZone(v) {
  try {
    new Intl.DateTimeFormat('en', { timeZone: v });
    return /^[A-Za-z_]+(\/[A-Za-z0-9_+-]+)+$|^UTC$/.test(v);
  } catch {
    return false;
  }
}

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

export function setAnswer(root, key, value) {
  if (!(key in KEYS)) return { ok: false, error: `unknown key ${key}. Keys: ${Object.keys(KEYS).join(', ')}` };
  const v = value.trim();
  const saved = v === 'skip' ? 'skipped' : key === 'KEYWORDS' ? v.toLowerCase() : v;
  if (saved !== 'skipped' && !KEYS[key].check(saved)) return { ok: false, error: `${key} must be ${KEYS[key].hint}` };
  const profile = { ...readProfile(root), [key]: saved };
  const body = Object.keys(KEYS).filter((k) => k in profile).map((k) => `${k}=${profile[k]}`).join('\n');
  const file = path.join(root, PROFILE_FILE);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `# Private. Git-ignored. Written by working-styles/default/scripts/profile.mjs.\n${body}\n`);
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

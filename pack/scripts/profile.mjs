// Each person's private start-up answers, kept in .agents/profile.local.env, which Git ignores.
//   node scripts/profile.mjs show                print the answers, one KEY=value per line
//   node scripts/profile.mjs missing             print the keys not answered yet ("skipped" counts as answered)
//   node scripts/profile.mjs set <KEY> <value>   check and save one answer ("skip" saves "skipped")
//   node scripts/profile.mjs hook                for the prompt hook: the next question to ask, or nothing
// Keys the seed does not own are kept as they are, so another tool can share the file.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_ROOT } from './lib.mjs';

export const PROFILE_FILE = '.agents/profile.local.env';
export const ROLES = ['reader', 'maintainer', 'builder', 'knowledge-area-owner'];

export function isZone(v) {
  try {
    new Intl.DateTimeFormat('en', { timeZone: v });
    return /^[A-Za-z_]+(\/[A-Za-z0-9_+-]+)+$|^UTC$/.test(v);
  } catch {
    return false;
  }
}

export const KEYS = {
  TIMEZONE: { check: isZone, hint: 'an IANA time zone name, such as Europe/Berlin or Asia/Singapore' },
  USER_TYPE: { check: (v) => ROLES.includes(v), hint: ROLES.join(', ') },
  USER_NAME: { check: (v) => v.length > 0 && v.length < 60 && !/[\n=]/.test(v), hint: 'the name the person wants to be called' },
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
  const file = path.join(root, PROFILE_FILE);
  return fs.existsSync(file) ? parseProfile(fs.readFileSync(file, 'utf8')) : {};
}

export const missingKeys = (profile) => Object.keys(KEYS).filter((k) => !(k in profile));

// The person's time zone: the profile's answer, else the machine's, else UTC.
export function timeZoneOf(root = DEFAULT_ROOT) {
  const zone = readProfile(root).TIMEZONE;
  if (zone && isZone(zone)) return zone;
  return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
}

// Saves one answer. Returns { ok } or { ok: false, error }.
export function setAnswer(root, key, value) {
  if (!(key in KEYS)) return { ok: false, error: `unknown key ${key}. Keys: ${Object.keys(KEYS).join(', ')}` };
  const v = String(value).trim();
  const saved = v === 'skip' ? 'skipped' : v;
  if (saved !== 'skipped' && !KEYS[key].check(saved)) return { ok: false, error: `${key} must be ${KEYS[key].hint}` };
  const profile = { ...readProfile(root), [key]: saved };
  const body = Object.entries(profile).map(([k, val]) => `${k}=${val}`).join('\n');
  const file = path.join(root, PROFILE_FILE);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `# Private. Git-ignored. Written by scripts/profile.mjs.\n${body}\n`);
  return { ok: true };
}

// The reminder the prompt hook adds to every message while an answer is missing, or '' when none is.
export function pendingQuestion(profile) {
  const missing = missingKeys(profile);
  if (!missing.length) return '';
  const [key] = missing;
  return `Start-up question pending. Before the user's request, ask this one question, with a suggestion: ${key} (${KEYS[key].hint}). `
    + `If the user's message is the answer, save it with \`node scripts/profile.mjs set ${key} <value>\`, then ask the next one (${missing.slice(1).join(', ') || 'none left'}). `
    + '"skip" saves `skipped`. When none is left, do the original request.';
}

function main() {
  const argv = process.argv.slice(2);
  const ri = argv.indexOf('--root');
  const root = ri >= 0 ? path.resolve(argv.splice(ri, 2)[1]) : DEFAULT_ROOT;
  const [cmd, key, ...rest] = argv;
  if (cmd === 'hook') {
    // Run by the UserPromptSubmit hook. It never blocks a prompt, so a failure prints nothing.
    try {
      const text = pendingQuestion(readProfile(root));
      if (text) console.log(text);
    } catch { /* never block the prompt */ }
  } else if (cmd === 'show') {
    for (const [k, v] of Object.entries(readProfile(root))) console.log(`${k}=${v}`);
  } else if (cmd === 'missing') {
    const missing = missingKeys(readProfile(root));
    for (const k of missing) console.log(`${k}: ${KEYS[k].hint}`);
  } else if (cmd === 'set' && key && rest.length) {
    const r = setAnswer(root, key, rest.join(' '));
    if (!r.ok) {
      console.error(`profile: ${r.error}`);
      process.exit(1);
    }
    console.log(`Saved ${key}.`);
  } else {
    console.error('usage: profile.mjs show | missing | set <KEY> <value> | hook');
    process.exit(1);
  }
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) main();

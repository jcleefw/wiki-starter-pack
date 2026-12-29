// Shared helpers for the wiki scripts: errors, git, knowledge areas, config, timestamps, front matter and footnotes.
// No dependencies: Node built-ins only. A later part adds a helper when a script calls it.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

export const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
export const DEFAULT_ROOT = path.resolve(SCRIPT_DIR, '..'); // scripts -> wiki root
export const CONFIG_FILE = 'wiki.config.json';
export const KNOWLEDGE_AREA_NAME = /^[a-z0-9][a-z0-9-]*$/;

export const toPosix = (p) => p.split(path.sep).join('/');

export const readText = (file) => fs.readFileSync(file, 'utf8');

// Every file under a folder, sorted. A missing folder gives an empty list. Skips git and package folders.
export function walk(dir, skip = new Set(['.git', 'node_modules'])) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (skip.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full, skip));
    else if (entry.isFile()) out.push(full);
  }
  return out.sort();
}

// An error a script prints as one line, without a stack trace.
export function fail(message) {
  const e = new Error(message);
  e.userFacing = true;
  throw e;
}

// Runs git in the wiki root. A failure becomes a one-line error.
export function git(root, args) {
  const r = spawnSync('git', args, { cwd: root, encoding: 'utf8' });
  if (r.status !== 0) fail(`git ${args.join(' ')}: ${(r.stderr || r.stdout).trim()}`);
  return r.stdout;
}

// The folder of a knowledge area. Refuses a bad name or a folder without knowledge-area.json.
export function knowledgeAreaDir(root, name) {
  if (!KNOWLEDGE_AREA_NAME.test(name || '')) fail(`knowledge area name "${name}" must be lower case letters, digits and dashes`);
  const dir = path.join(root, 'knowledge-areas', name);
  if (!fs.existsSync(path.join(dir, 'knowledge-area.json'))) fail(`no knowledge area "${name}": knowledge-areas/${name}/knowledge-area.json is missing`);
  return dir;
}

// ---------- Config ----------

// The values a wiki gets when its config leaves a key out.
export const DEFAULT_CONFIG = Object.freeze({
  timestamps: Object.freeze({ format: 'YYYY-MM-DD HH:mm' }),
  subjectKind: 'subject',
  // Host lists for the redaction options KEEP_WORK_EMAILS and REDACT_INTERNAL_LINK. A list does nothing while its option is off.
  redaction: Object.freeze({ workEmailDomains: Object.freeze([]), internalHosts: Object.freeze([]) }),
});

// A host name such as "example.com": lower case labels joined by dots, with no scheme or path.
const HOST_NAME = /^(?=.{1,253}$)[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/;
// An internal host may carry a path, such as "github.com/example-org", when the host itself is public.
const HOST_PATH = /^[^/]+(\/[A-Za-z0-9._~-]+)+$/;
const isInternalHost = (h) => typeof h === 'string' && HOST_NAME.test(h.split('/')[0]) && (!h.includes('/') || HOST_PATH.test(h));

const isPlainObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

// Format tokens. Any other character in a format is written as it stands.
const TOKEN_RE = /YYYY|MM|DD|HH|mm|ss/g;

// A format must name the date in full. Letters outside the tokens are refused, so a typo such as "hh:mm" is caught.
export function formatProblems(format) {
  const problems = [];
  for (const need of ['YYYY', 'MM', 'DD']) if (!format.includes(need)) problems.push(`needs ${need}`);
  const letters = format.replace(TOKEN_RE, '').match(/[A-Za-z]/g);
  if (letters) problems.push(`unknown letters "${[...new Set(letters)].join('')}", use YYYY MM DD HH mm ss`);
  return problems;
}

// Lists what is wrong with a config. An empty list means it is fine.
export function configProblems(config) {
  const problems = [];
  const format = config.timestamps?.format;
  if (typeof format !== 'string' || !format.trim()) problems.push('timestamps.format must be a non-empty string');
  else problems.push(...formatProblems(format).map((p) => `timestamps.format: ${p}`));
  if (typeof config.subjectKind !== 'string' || !config.subjectKind.trim()) problems.push('subjectKind must be a non-empty string');
  for (const key of ['workEmailDomains', 'internalHosts']) {
    const list = config.redaction?.[key];
    if (!Array.isArray(list)) problems.push(`redaction.${key} must be a list of host names`);
    else if (key === 'internalHosts') {
      for (const h of list) if (!isInternalHost(h)) problems.push(`redaction.${key}: "${h}" is not a host such as example.com, or a host and path such as github.com/example-org`);
    } else for (const h of list) if (typeof h !== 'string' || !HOST_NAME.test(h)) problems.push(`redaction.${key}: "${h}" is not a host name such as example.com`);
  }
  return problems;
}

// Reads wiki.config.json from the wiki root, fills the keys it leaves out and checks it.
// A missing file gives the defaults. A broken file throws, naming the problem.
export function loadConfig(root = DEFAULT_ROOT) {
  const file = path.join(root, CONFIG_FILE);
  let raw = {};
  if (fs.existsSync(file)) {
    try {
      raw = JSON.parse(fs.readFileSync(file, 'utf8'));
    } catch (e) {
      throw new Error(`${CONFIG_FILE} is not valid JSON: ${e.message}`);
    }
    if (!isPlainObject(raw)) throw new Error(`${CONFIG_FILE} must hold one JSON object`);
  }
  const config = {
    timestamps: { ...DEFAULT_CONFIG.timestamps, ...(isPlainObject(raw.timestamps) ? raw.timestamps : {}) },
    subjectKind: raw.subjectKind ?? DEFAULT_CONFIG.subjectKind,
    redaction: { ...DEFAULT_CONFIG.redaction, ...(isPlainObject(raw.redaction) ? raw.redaction : {}) },
  };
  const problems = configProblems(config);
  if (problems.length) throw new Error(`${CONFIG_FILE}: ${problems.join(', ')}`);
  return config;
}

// ---------- Timestamps ----------

// What each format token reads from a moment, and how wide it is written.
const TOKENS = {
  YYYY: { part: 'year', width: 4 },
  MM: { part: 'month', width: 2 },
  DD: { part: 'day', width: 2 },
  HH: { part: 'hour', width: 2 },
  mm: { part: 'minute', width: 2 },
  ss: { part: 'second', width: 2 },
};

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');


// The date and time of a moment in a time zone, as numbers.
function partsIn(date, timeZone) {
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone, hourCycle: 'h23',
    year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
  });
  const parts = {};
  for (const p of fmt.formatToParts(date)) if (p.type !== 'literal') parts[p.type] = Number(p.value);
  return parts;
}

// Writes a moment in the given format and time zone. The zone defaults to UTC.
export function formatTimestamp(date, format, timeZone = 'UTC') {
  const parts = partsIn(date, timeZone);
  return format.replace(TOKEN_RE, (tok) => String(parts[TOKENS[tok].part]).padStart(TOKENS[tok].width, '0'));
}

// Reads a timestamp written in the format. Returns its parts as numbers, or null when the text
// does not match the format or names a date or time that does not exist, such as 2026-02-30.
// A format with no time tokens reads as midnight.
export function parseTimestamp(text, format) {
  const order = [];
  let re = '';
  let last = 0;
  for (const m of format.matchAll(TOKEN_RE)) {
    re += escapeRe(format.slice(last, m.index)) + `(\\d{${TOKENS[m[0]].width}})`;
    order.push(TOKENS[m[0]].part);
    last = m.index + m[0].length;
  }
  re += escapeRe(format.slice(last));
  const match = String(text).match(new RegExp(`^${re}$`));
  if (!match) return null;
  const parts = { hour: 0, minute: 0, second: 0 };
  order.forEach((part, i) => { parts[part] = Number(match[i + 1]); });
  const d = new Date(Date.UTC(parts.year, parts.month - 1, parts.day));
  const real = d.getUTCFullYear() === parts.year && d.getUTCMonth() === parts.month - 1 && d.getUTCDate() === parts.day
    && parts.hour < 24 && parts.minute < 60 && parts.second < 60;
  return real ? parts : null;
}

export const isTimestamp = (text, format) => parseTimestamp(text, format) !== null;

// ---------- Front matter ----------

function scalar(raw) {
  let s = raw.trim();
  if (/^"(.*)"$/.test(s) || /^'(.*)'$/.test(s)) return s.slice(1, -1);
  s = s.replace(/\s+#.*$/, '').trim();
  if (s === 'true') return true;
  if (s === 'false') return false;
  if (s.startsWith('[') && s.endsWith(']')) return s.slice(1, -1).split(',').map((x) => scalar(x)).filter((x) => x !== '');
  return s;
}

// Reads the small YAML subset used in front matter: `key: value`, and `key:` followed by `- item` lines.
// Returns { data, body }, plus `error` when the block cannot be read. A file with no front matter has data null.
export function parseFrontMatter(text) {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  if (lines[0].trim() !== '---') return { data: null, body: text };
  const end = lines.findIndex((l, i) => i > 0 && l.trim() === '---');
  if (end === -1) return { data: null, body: text, error: 'front matter is not closed with ---' };
  const data = {};
  let key = null;
  for (let i = 1; i < end; i++) {
    const raw = lines[i];
    if (!raw.trim() || raw.trim().startsWith('#')) continue;
    const item = raw.match(/^\s*-\s+(.*)$/);
    if (item) {
      if (!key) return { data: null, body: text, error: `line ${i + 1}: list item without a key` };
      if (!Array.isArray(data[key])) data[key] = [];
      data[key].push(scalar(item[1]));
      continue;
    }
    const kv = raw.match(/^([A-Za-z_][\w-]*):(?:\s+(.*))?$/);
    if (!kv) return { data: null, body: text, error: `line ${i + 1}: cannot read "${raw.trim()}"` };
    key = kv[1];
    data[key] = (kv[2] ?? '').trim() === '' ? [] : scalar(kv[2]);
  }
  return { data, body: lines.slice(end + 1).join('\n') };
}

// ---------- Footnotes ----------

// Finds footnote references and definitions, with 1-based line numbers.
// Code fences are skipped, so an example footnote inside one is not counted.
//   refs: [{ label, line }]         from "text.[^1]"
//   defs: [{ label, target, line }] from "[^1]: sources/notes.md"
export function parseFootnotes(text, firstLine = 1) {
  const refs = [];
  const defs = [];
  let fence = false;
  text.replace(/\r\n/g, '\n').split('\n').forEach((raw, i) => {
    const line = firstLine + i;
    if (/^\s*(```|~~~)/.test(raw)) { fence = !fence; return; }
    if (fence) return;
    const def = raw.match(/^\[\^([^\]\s]+)\]:\s*(.*)$/);
    if (def) { defs.push({ label: def[1], target: def[2].trim(), line }); return; }
    for (const m of raw.matchAll(/\[\^([^\]\s]+)\]/g)) refs.push({ label: m[1], line });
  });
  return { refs, defs };
}

// A footnote target is one relative source path and nothing else: no link text, no date, no URL.
export function isPathTarget(target) {
  if (!target || /\s/.test(target)) return false;
  if (/^[a-z][a-z0-9+.-]*:/i.test(target)) return false; // a URL or a drive letter
  if (target.startsWith('/') || target.split('/').includes('..')) return false;
  return /[^/]\.[A-Za-z0-9]+$/.test(target);
}

// Shared helpers for the wiki scripts: errors, git, knowledge areas, config, timestamps, front matter and footnotes.
// No dependencies: Node built-ins only.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

export const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
export const DEFAULT_ROOT = path.resolve(SCRIPT_DIR, '..'); // scripts -> wiki root
export const CONFIG_FILE = 'wiki.config.json';

export const toPosix = (p) => p.split(path.sep).join('/');

export function readText(file) {
  return fs.readFileSync(file, 'utf8');
}

// Every file under a folder, sorted. Skips git and package folders.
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

// ---------- Errors, git and knowledge areas ----------

export const KNOWLEDGE_AREA_NAME = /^[a-z0-9][a-z0-9-]*$/;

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

// The folder of a knowledge area. Refuses a bad name or a knowledge area without knowledge-area.json.
export function knowledgeAreaDir(root, knowledgeArea) {
  if (!KNOWLEDGE_AREA_NAME.test(knowledgeArea || '')) fail(`knowledge area name "${knowledgeArea}" must be lower case letters, digits and dashes`);
  const dir = path.join(root, 'knowledge-areas', knowledgeArea);
  if (!fs.existsSync(path.join(dir, 'knowledge-area.json'))) fail(`no knowledge area "${knowledgeArea}": knowledge-areas/${knowledgeArea}/knowledge-area.json is missing`);
  return dir;
}

// ---------- Config ----------

// The values a wiki gets when its config leaves a key out.
export const DEFAULT_CONFIG = Object.freeze({
  timestamps: Object.freeze({ format: 'YYYY-MM-DD HH:mm' }),
  subjectKind: 'subject',
  // check.mjs warns when a knowledge area's decisions.md reaches rowLimit rows, or gains trimAfter rows since its last trim.
  decisions: Object.freeze({ rowLimit: 100, trimAfter: 30 }),
  // check.mjs warns when a knowledge area's git-ignored held/ folder holds heldWarnAt sources or more.
  sources: Object.freeze({ heldWarnAt: 5 }),
  // ingest.mjs start splits the changed sources into groups of at most groupSize, oldest first.
  ingest: Object.freeze({ groupSize: 8 }),
  // Words a user starts a message with, and what the agent does. scripts/keywords.mjs acts on them.
  keywords: Object.freeze({
    discuss: 'Start a discussion. Approving an item only queues it. Change no file until the user says "go".',
    proof: 'Show the evidence: quote the file and line. Change no file this turn.',
  }),
});

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

// Fills the keys the project left out from the defaults, one level deep.
function withDefaults(raw) {
  const out = {};
  for (const [key, def] of Object.entries(DEFAULT_CONFIG)) {
    const given = raw[key];
    out[key] = isPlainObject(def) && isPlainObject(given) ? { ...def, ...given } : given ?? (isPlainObject(def) ? { ...def } : def);
  }
  for (const [key, value] of Object.entries(raw)) if (!(key in out)) out[key] = value;
  return out;
}

// Lists what is wrong with a config. An empty list means it is fine.
export function configProblems(config) {
  const problems = [];
  const format = config.timestamps?.format;
  if (typeof format !== 'string' || !format.trim()) problems.push('timestamps.format must be a non-empty string');
  else problems.push(...formatProblems(format).map((p) => `timestamps.format: ${p}`));
  if (typeof config.subjectKind !== 'string' || !config.subjectKind.trim()) problems.push('subjectKind must be a non-empty string');
  for (const key of ['rowLimit', 'trimAfter']) {
    const v = isPlainObject(config.decisions) ? config.decisions[key] : undefined;
    if (!Number.isInteger(v) || v < 1) problems.push(`decisions.${key} must be a whole number above 0`);
  }
  const held = isPlainObject(config.sources) ? config.sources.heldWarnAt : undefined;
  if (!Number.isInteger(held) || held < 1) problems.push('sources.heldWarnAt must be a whole number above 0');
  const size = isPlainObject(config.ingest) ? config.ingest.groupSize : undefined;
  if (!Number.isInteger(size) || size < 1) problems.push('ingest.groupSize must be a whole number above 0');
  if (!isPlainObject(config.keywords) || Object.values(config.keywords).some((v) => typeof v !== 'string' || !v.trim())) {
    problems.push('keywords must map each word to a non-empty string');
  }
  return problems;
}

// Reads wiki.config.json from the wiki root, fills defaults and checks it.
// A missing file gives the defaults. A broken file throws, naming the problem.
export function loadConfig(root = DEFAULT_ROOT) {
  const file = path.join(root, CONFIG_FILE);
  let raw = {};
  if (fs.existsSync(file)) {
    try {
      raw = JSON.parse(readText(file));
    } catch (e) {
      throw new Error(`${CONFIG_FILE} is not valid JSON: ${e.message}`);
    }
    if (!isPlainObject(raw)) throw new Error(`${CONFIG_FILE} must hold one JSON object`);
  }
  const config = withDefaults(raw);
  const problems = configProblems(config);
  if (problems.length) throw new Error(`${CONFIG_FILE}: ${problems.join('; ')}`);
  return config;
}

// ---------- Timestamps ----------

// Format tokens. Any other character in a format is written as it stands.
const TOKENS = {
  YYYY: { re: '(\\d{4})', part: 'year', width: 4 },
  MM: { re: '(\\d{2})', part: 'month', width: 2 },
  DD: { re: '(\\d{2})', part: 'day', width: 2 },
  HH: { re: '(\\d{2})', part: 'hour', width: 2 },
  mm: { re: '(\\d{2})', part: 'minute', width: 2 },
  ss: { re: '(\\d{2})', part: 'second', width: 2 },
};
const TOKEN_RE = /YYYY|MM|DD|HH|mm|ss/g;

// A format must name the date in full. Letters outside the tokens are refused,
// so a typo such as "YYYY-MM-DD hh:mm" is caught and not written as text.
export function formatProblems(format) {
  const problems = [];
  for (const need of ['YYYY', 'MM', 'DD']) if (!format.includes(need)) problems.push(`needs ${need}`);
  const rest = format.replace(TOKEN_RE, '');
  const letters = rest.match(/[A-Za-z]/g);
  if (letters) problems.push(`unknown letters "${[...new Set(letters)].join('')}"; use YYYY MM DD HH mm ss`);
  return problems;
}

function escapeRe(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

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

// Reads a timestamp written in the format. Returns its parts, or null when the
// text does not match the format or names a date or time that does not exist.
export function parseTimestamp(text, format) {
  const order = [];
  let re = '';
  let last = 0;
  for (const m of format.matchAll(TOKEN_RE)) {
    re += escapeRe(format.slice(last, m.index)) + TOKENS[m[0]].re;
    order.push(TOKENS[m[0]].part);
    last = m.index + m[0].length;
  }
  re += escapeRe(format.slice(last));
  const match = String(text).match(new RegExp(`^${re}$`));
  if (!match) return null;
  const parts = { hour: 0, minute: 0, second: 0 };
  order.forEach((part, i) => { parts[part] = Number(match[i + 1]); });
  const d = new Date(Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second));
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
  if (s.startsWith('[') && s.endsWith(']')) {
    return s.slice(1, -1).split(',').map((x) => scalar(x)).filter((x) => x !== '');
  }
  return s;
}

// Reads the small YAML subset used in front matter: `key: value`, and `key:` followed by `- item` lines.
// Returns { data, body, bodyStartLine }, plus `error` when the block cannot be read.
export function parseFrontMatter(text) {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  if (lines[0].trim() !== '---') return { data: null, body: text, bodyStartLine: 1 };
  let end = -1;
  for (let i = 1; i < lines.length; i++) {
    if (lines[i].trim() === '---') { end = i; break; }
  }
  if (end === -1) return { data: null, body: text, bodyStartLine: 1, error: 'front matter is not closed with ---' };
  const data = {};
  let key = null;
  for (let i = 1; i < end; i++) {
    const raw = lines[i];
    if (!raw.trim() || raw.trim().startsWith('#')) continue;
    const item = raw.match(/^\s*-\s+(.*)$/);
    if (item) {
      if (!key) return { data: null, body: text, bodyStartLine: 1, error: `line ${i + 1}: list item without a key` };
      if (!Array.isArray(data[key])) data[key] = [];
      data[key].push(scalar(item[1]));
      continue;
    }
    const kv = raw.match(/^([A-Za-z_][\w-]*):(?:\s+(.*))?$/);
    if (!kv) return { data: null, body: text, bodyStartLine: 1, error: `line ${i + 1}: cannot read "${raw.trim()}"` };
    key = kv[1];
    const value = kv[2] ?? '';
    data[key] = value.trim() === '' ? [] : scalar(value);
  }
  return { data, body: lines.slice(end + 1).join('\n'), bodyStartLine: end + 2 };
}

// ---------- Footnotes ----------

// Finds footnote references and definitions, with 1-based line numbers.
// Code fences are skipped, so an example footnote inside one is not counted.
//   refs: [{ label, line }]       from "text.[^1]"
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

// Finds sentences that name a meeting or source by its position, such as "a later meeting"
// (DATES_ONLY_ON_DECISIONS). A page is read in any order, so a position has no meaning.
const POSITIONAL = /\b(?:(?:a|the|one|two|three|several)\s+(?:later|earlier|previous|next|following|prior|subsequent|last)\s+(?:meetings?|sessions?|calls?|weeks?)|the\s+(?:meeting|session|call|week)\s+(?:before|after)|(?:a|one|two|three)\s+(?:weeks?|meetings?)\s+(?:later|earlier|before|after))\b/i;

export function positionalPhrases(text) {
  const found = [];
  text.split('\n').forEach((raw, i) => {
    if (/^\[\^[^\]]+\]:/.test(raw)) return;
    const m = raw.match(POSITIONAL);
    if (m) found.push({ line: i + 1, phrase: m[0] });
  });
  return found;
}

// Renumbers a page's footnotes 1, 2, 3 in the order the text first cites them. Two labels
// with the same target become one. Definitions move to the end, in order, and an unused
// one is dropped. A citation with no definition keeps its label, for check.mjs to name.
export function renumberFootnotes(text) {
  const { refs, defs } = parseFootnotes(text);
  const targetOf = new Map();
  for (const d of defs) if (!targetOf.has(d.label)) targetOf.set(d.label, d.target);
  const numberOf = new Map();
  const order = [];
  for (const r of refs) {
    const target = targetOf.get(r.label);
    if (target === undefined || numberOf.has(target)) continue;
    numberOf.set(target, order.length + 1);
    order.push(target);
  }
  let fence = false;
  const body = [];
  for (const raw of text.replace(/\r\n/g, '\n').split('\n')) {
    if (/^\s*(```|~~~)/.test(raw)) { fence = !fence; body.push(raw); continue; }
    if (fence) { body.push(raw); continue; }
    if (/^\[\^([^\]\s]+)\]:/.test(raw)) continue;
    body.push(raw.replace(/\[\^([^\]\s]+)\]/g, (m, label) => {
      const target = targetOf.get(label);
      return target === undefined ? m : `[^${numberOf.get(target)}]`;
    }));
  }
  while (body.length && !body[body.length - 1].trim()) body.pop();
  const notes = order.map((t, i) => `[^${i + 1}]: ${t}`);
  return `${body.join('\n')}\n${notes.length ? `\n${notes.join('\n')}\n` : ''}`;
}

// A footnote target is one relative source path and nothing else: no link text, no date, no URL.
export function isPathTarget(target) {
  if (!target || /\s/.test(target)) return false;
  if (/^[a-z][a-z0-9+.-]*:/i.test(target)) return false; // a URL or a drive letter
  if (target.startsWith('/') || target.split('/').includes('..')) return false;
  return /[^/]\.[A-Za-z0-9]+$/.test(target);
}

#!/usr/bin/env node
// The add step: a source enters a knowledge area.
//
//   node scripts/add.mjs start <file> --knowledge-area <name> [--origin <where it came from>] [--replace | --name <new name>]
//     Copies a text file into knowledge-areas/<name>/sources/ and replaces known private
//     formats with [removed: <kind>]. Two options change this pass: KEEP_WORK_EMAILS keeps an email
//     at redaction.workEmailDomains, and REDACT_INTERNAL_LINK removes a link to redaction.internalHosts.
//     In a public wiki, PEOPLE_FILE swaps each name in .agents/people.local.md for its role. A Markdown file gets its fields in front matter.
//     Any other text file gets a row in sources/ADDED.md. Nothing is committed yet.
//     It prints the redaction rules with only the options this wiki turned on, and refuses before
//     copying when a required option is not picked yet.
//     Next, the wiki-redaction-agent reads the copy for names and context, following those rules.
//     A name already in sources/ is refused: --replace for a new version of that
//     source, --name for a different file.
//
//   node scripts/add.mjs finish <path> --verdict clean
//     The gate. Runs the patterns again and checks the fields, then commits the
//     source alone, with ADDED.md when it has a row there.
//
//   node scripts/add.mjs finish <path> --verdict hold --reason "<why>"
//     Moves the source to knowledge-areas/<name>/held/, which git ignores, so it cannot be
//     committed by accident. A person decides what happens to it.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { DEFAULT_ROOT, loadConfig, formatTimestamp, parseFrontMatter, toPosix, fail, git, knowledgeAreaDir } from './lib.mjs';
import { KEEP_FILE } from './knowledge-area.mjs';
import { printRules, readConfig, optionsOn } from './rules.mjs';
import { readPeople } from './people.mjs';

// ---------- Redaction patterns ----------

// Known formats, most specific first, so a key inside a URL is caught as a key.
// Names and private context are not here: only an agent can judge those.
export const PATTERNS = [
  { kind: 'private key', re: /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g },
  { kind: 'token', re: /\beyJ[\w-]{8,}\.eyJ[\w-]{8,}\.[\w-]{8,}/g },
  { kind: 'key', re: /\b(?:sk|pk|rk)[-_](?:live|test|proj)?[-_]?[A-Za-z0-9]{16,}\b/g },
  { kind: 'key', re: /\b(?:ghp|gho|ghs|ghu|github_pat|xox[abpors])[_-][A-Za-z0-9_-]{16,}\b/g },
  { kind: 'key', re: /\bAKIA[0-9A-Z]{16}\b/g },
  { kind: 'password', re: /(?<=\b[a-z][a-z0-9+.-]*:\/\/[^\s:/@]+:)[^\s@/]+(?=@)/gi },
  // The lookahead skips a placeholder, so a redacted line passes add finish.
  { kind: 'secret', re: /(?<=\b(?:api[_-]?key|secret|token|password|passwd)\b["']?\s*[:=]\s*["']?)(?!\[removed: )[^\s"',;]{6,}/gi },
  // A role mailbox, such as support@ or info@, is a public contact (KEEP_ORGS), so it stays.
  { kind: 'email', re: /\b(?!(?:support|help|helpdesk|info|contact|enquiries|inquiries|sales|hello|noreply|no-reply)@)[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/gi },
  { kind: 'phone', re: /\+\d[\d ().-]{7,}\d/g },
];

const placeholder = (kind) => `[removed: ${kind}]`;
const lineOf = (text, index) => text.slice(0, index).split('\n').length;
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// A host on a list, or a subdomain of one: "mail.example.com" is at "example.com".
const atHost = (host, list) => list.some((h) => host === h || host.endsWith(`.${h}`));

// The settings the redaction options give pass 1, read from wiki.config.json.
//   keepEmailDomains: KEEP_WORK_EMAILS keeps an email at these domains.
//   internalHosts: REDACT_INTERNAL_LINK removes a link to these hosts, or to these host paths.
//   people: PEOPLE_FILE in a public wiki swaps each listed name and alias for its role.
// A list counts only while its option is on.
export function redactionSettings(root = DEFAULT_ROOT) {
  const { redaction } = loadConfig(root);
  const on = optionsOn(readConfig(root));
  if (on.has('KEEP_WORK_EMAILS') && !redaction.workEmailDomains.length) fail('KEEP_WORK_EMAILS is on, but redaction.workEmailDomains in wiki.config.json is empty: a builder lists the team\'s work domains');
  return {
    keepEmailDomains: on.has('KEEP_WORK_EMAILS') ? redaction.workEmailDomains : [],
    internalHosts: on.has('REDACT_INTERNAL_LINK') ? redaction.internalHosts : [],
    people: on.has('WIKI_PUBLIC') ? readPeople(root)?.people ?? [] : [],
  };
}

// Every listed name and alias, longest first, so "Jane Doe" is swapped before "Jane".
// A name inside a word or an email address is left alone.
function nameSwap(people) {
  const roles = new Map();
  for (const p of people) for (const n of [p.name, ...p.aliases]) if (!roles.has(n)) roles.set(n, p.role);
  const names = [...roles.keys()].sort((a, b) => b.length - a.length).map(escapeRe);
  // The group catches a bare apostrophe after the name, as in "James' work".
  return { re: new RegExp(`(?<![\\p{L}\\p{N}_@.])(${names.join('|')})(?![\\p{L}\\p{N}_@])(['’](?![\\p{L}\\p{N}]))?`, 'gu'), roles };
}

// A role at the start of a line, a list item, a table cell or a sentence starts with a capital.
const START = /(?:^|[.!?]\s+|^\s*(?:[-*+>#|]+\s*|\d+[.)]\s*)+)$/;
const roleText = (role, before) => (START.test(before) ? `The ${role}` : `the ${role}`);

// A link to an internal host, with or without its scheme, up to the next space or closing mark.
// A plain host also covers its subdomains. A host with a path, such as "github.com/example-org",
// covers only links under that path, so other links to a public host stay.
// A path never ends in punctuation, so the full stop after a link stays.
// The lookbehind skips the host part of an email address.
function internalLinkRe(hosts) {
  const tail = `(?:[^\\s<>()\\[\\]"'\`]*[^\\s<>()\\[\\]"'\`.,;:!?])?`;
  const entry = (h) => {
    const [host, ...rest] = h.split('/');
    if (rest.length) return `(?:www\\.)?${escapeRe(host)}\\/${rest.map(escapeRe).join('\\/')}(?![\\w.-]*[\\w-])(?:[\\/?#]${tail})?`;
    return `(?:[a-z0-9-]+\\.)*${escapeRe(host)}(?::\\d+)?(?![\\w.-]*[\\w-])(?:\\/${tail})?`;
  };
  return new RegExp(`(?<![\\w@.-])(?:https?:\\/\\/)?(?:${hosts.map(entry).join('|')})`, 'gi');
}

// Replaces every pattern match with a placeholder.
// Returns the new text and one hit per match: { kind, line }. A line is counted after the
// earlier patterns ran, so it matches the redacted copy. The one exception: in a file with
// two private keys, the second key's line is counted before the first key shrank.
// An internal link goes first and whole, so a key inside it is removed with it.
// Listed names go last, after emails, so a name inside an address is removed with the address.
export function redact(text, { keepEmailDomains = [], internalHosts = [], people = [] } = {}) {
  const patterns = [
    ...(internalHosts.length ? [{ kind: 'internal link', re: internalLinkRe(internalHosts) }] : []),
    ...PATTERNS.map((p) => (p.kind === 'email' && keepEmailDomains.length ? { ...p, keep: (m) => atHost(m.split('@')[1].toLowerCase(), keepEmailDomains) } : p)),
  ];
  const hits = [];
  let out = text;
  for (const { kind, re, keep } of patterns) {
    out = out.replace(re, (match, ...rest) => {
      if (keep?.(match)) return match;
      const offset = rest.find((x) => typeof x === 'number');
      hits.push({ kind, line: lineOf(out, offset) });
      return placeholder(kind);
    });
  }
  if (people.length) {
    const { re, roles } = nameSwap(people);
    out = out.replace(re, (match, name, mark = '', offset, whole) => {
      hits.push({ kind: 'name', line: lineOf(whole, offset) });
      const before = whole.slice(whole.lastIndexOf('\n', offset - 1) + 1, offset);
      // After a name ending in s, a bare apostrophe is a possessive, and the role takes "'s".
      // After any other name, it is a closing quote and stays as it is.
      const possessive = mark && /s$/i.test(name) ? `${mark}s` : mark;
      return roleText(roles.get(name), before) + possessive;
    });
  }
  return { text: out, hits: hits.sort((a, b) => a.line - b.line) };
}

// Adds keys to the front matter that it does not have yet. Keeps the rest as written.
function withFrontMatter(text, fields) {
  const { data, error } = parseFrontMatter(text);
  if (error) fail(`the file's front matter cannot be read: ${error}`);
  const missing = Object.entries(fields).filter(([k, v]) => v && !(data && k in data));
  const lines = missing.map(([k, v]) => `${k}: ${/[:#]|^\s|\s$/.test(v) ? JSON.stringify(v) : v}`);
  if (!data) return `---\n${lines.join('\n')}\n---\n${text}`;
  if (!lines.length) return text;
  return text.replace(/^---\r?\n/, `---\n${lines.join('\n')}\n`);
}

// ---------- ADDED.md: fields for sources that cannot hold front matter ----------

export const ADDED_FILE = 'ADDED.md';
// A file in sources/ is a source unless it is one of the two above.
export const isSource = (file) => ![ADDED_FILE, KEEP_FILE].includes(path.posix.basename(toPosix(file)));
const ADDED_HEAD = '# Added sources\n\nFields for sources that cannot hold front matter. Written by `scripts/add.mjs`.\n\n| File | Added | Origin |\n|---|---|---|\n';
const cell = (v) => String(v ?? '').replace(/\|/g, '\\|').replace(/\s+/g, ' ').trim();

// Reads the rows of a knowledge area's ADDED.md: { file, added, origin } each.
export function readAdded(sourcesDir) {
  const file = path.join(sourcesDir, ADDED_FILE);
  return fs.existsSync(file) ? parseAdded(fs.readFileSync(file, 'utf8')) : [];
}

function parseAdded(text) {
  const rows = [];
  for (const line of text.split('\n')) {
    if (!line.startsWith('| ') || line.startsWith('| File |')) continue;
    const cells = line.slice(1, -1).split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, '|'));
    if (cells.length >= 3) rows.push({ file: cells[0], added: cells[1], origin: cells[2] });
  }
  return rows;
}

// Writes the rows back, one per file, sorted by file name.
function writeAdded(sourcesDir, rows) {
  const file = path.join(sourcesDir, ADDED_FILE);
  if (!rows.length) { if (fs.existsSync(file)) fs.rmSync(file); return; }
  const body = [...rows].sort((a, b) => a.file.localeCompare(b.file))
    .map((r) => `| ${cell(r.file)} | ${cell(r.added)} | ${cell(r.origin)} |`).join('\n');
  fs.writeFileSync(file, `${ADDED_HEAD}${body}\n`);
}

// ---------- start ----------

const isMarkdown = (name) => path.extname(name).toLowerCase() === '.md';

// A file with a null byte in its first 8 KB is treated as binary.
function isBinary(file) {
  const fd = fs.openSync(file, 'r');
  const buf = Buffer.alloc(8192);
  const n = fs.readSync(fd, buf, 0, buf.length, 0);
  fs.closeSync(fd);
  return buf.subarray(0, n).includes(0);
}

export function addStart({ root = DEFAULT_ROOT, file, knowledgeArea, origin = '', replace = false, name, now = new Date(), timeZone }) {
  const config = loadConfig(root);
  const dir = knowledgeAreaDir(root, knowledgeArea);
  if (!file || !fs.existsSync(file) || !fs.statSync(file).isFile()) fail(`no file at "${file}"`);
  if (isBinary(file)) fail('binary files are not supported yet: add a text version of it');
  if (replace && name) fail('pass --replace or --name, not both');

  const base = name ?? path.basename(file);
  if (!base || base !== path.basename(base) || base.startsWith('.') || /[|\\]/.test(base)) fail(`"${base}" is not a plain file name`);
  if (base === ADDED_FILE) fail(`${ADDED_FILE} is the list add.mjs writes: give the file another --name`);
  if (base === KEEP_FILE) fail(`${KEEP_FILE} keeps the folder in git: give the file another --name`);

  const sources = path.join(dir, 'sources');
  const target = path.join(sources, base);
  const rel = toPosix(path.relative(root, target));
  if (path.resolve(file) === path.resolve(target)) fail('the file is already in sources/: add it from outside the knowledge area');
  if (fs.existsSync(target) && !replace) fail(`${rel} exists: pass --replace for a new version of it, or --name <new name> for a different file`);

  const zone = timeZone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  const added = formatTimestamp(now, config.timestamps.format, zone);
  const settings = redactionSettings(root);
  const { text, hits } = redact(fs.readFileSync(file, 'utf8'), settings);
  // The origin is committed too, in front matter or ADDED.md, so it is redacted the same way.
  const cleanOrigin = redact(origin || '', settings);
  origin = cleanOrigin.text;
  const originHits = cleanOrigin.hits.map(({ kind }) => ({ kind, in: 'origin' }));
  fs.mkdirSync(sources, { recursive: true });

  if (isMarkdown(base)) {
    const out = withFrontMatter(text, { added, origin });
    // Front matter goes in at the top, so every hit moves down by the lines it added.
    const shift = out.split('\n').length - text.split('\n').length;
    fs.writeFileSync(target, out);
    return { path: rel, hits: [...originHits, ...hits.map((h) => ({ ...h, line: h.line + shift }))] };
  }
  fs.writeFileSync(target, text);
  writeAdded(sources, [...readAdded(sources).filter((r) => r.file !== base), { file: base, added, origin }]);
  return { path: rel, hits: [...originHits, ...hits], added: toPosix(path.relative(root, path.join(sources, ADDED_FILE))) };
}

// ---------- finish ----------

// A file's text in the last commit, or null when the commit does not hold it.
function inHead(root, rel) {
  const r = spawnSync('git', ['show', `HEAD:${rel}`], { cwd: root, encoding: 'utf8' });
  return r.status === 0 ? r.stdout : null;
}

export function addFinish({ root = DEFAULT_ROOT, source, verdict, reason = '' }) {
  const rel = toPosix(path.normalize(source || ''));
  const m = rel.match(/^knowledge-areas\/([^/]+)\/sources\/([^/]+)$/);
  if (!m || m[2] === ADDED_FILE) fail('give the path add start printed: knowledge-areas/<knowledge-area>/sources/<file>');
  const [, knowledgeArea, name] = m;
  const dir = knowledgeAreaDir(root, knowledgeArea);
  const sources = path.join(dir, 'sources');
  const full = path.join(root, rel);
  if (!fs.existsSync(full)) fail(`no file at ${rel}`);
  const addedRel = toPosix(path.join('knowledge-areas', knowledgeArea, 'sources', ADDED_FILE));
  const rows = readAdded(sources);

  if (verdict === 'hold') {
    if (!reason.trim()) fail('a hold needs --reason, so the person deciding knows why');
    const heldDir = path.join(dir, 'held');
    const heldRel = toPosix(path.join('knowledge-areas', knowledgeArea, 'held', name));
    // A second hold of one name would overwrite the first, which still waits for a person.
    if (fs.existsSync(path.join(heldDir, name))) fail(`${heldRel} is already waiting for a person: deal with it first, or add this file with --name`);
    fs.mkdirSync(heldDir, { recursive: true });
    fs.renameSync(full, path.join(heldDir, name));
    fs.appendFileSync(path.join(heldDir, 'HELD.md'), `- ${name}: ${reason.trim()}\n`);
    // A held --replace leaves the committed version in place: the hold stops the new one only.
    const committed = inHead(root, rel);
    if (committed !== null) fs.writeFileSync(full, committed);
    const headRow = inHead(root, addedRel);
    const keep = headRow === null ? undefined : parseAdded(headRow).find((r) => r.file === name);
    if (rows.some((r) => r.file === name) || keep) writeAdded(sources, [...rows.filter((r) => r.file !== name), ...(keep && committed !== null ? [keep] : [])]);
    return { held: toPosix(path.join('knowledge-areas', knowledgeArea, 'held', name)) };
  }
  if (verdict !== 'clean') fail('--verdict must be clean or hold');

  const text = fs.readFileSync(full, 'utf8');
  const settings = redactionSettings(root);
  const left = redact(text, settings).hits;
  if (left.length) fail(`${rel} still has ${left.map((h) => `${h.kind} on line ${h.line}`).join(', ')}: run add start again`);
  const paths = [rel];
  if (isMarkdown(name)) {
    const { data, error } = parseFrontMatter(text);
    if (error || !data?.added) fail(`${rel} has no "added" in its front matter: run add start again`);
  } else {
    const row = rows.find((r) => r.file === name && r.added);
    if (!row) fail(`${addedRel} has no row for ${name}: run add start again`);
    const inRow = redact(row.origin, settings).hits;
    if (inRow.length) fail(`${addedRel} still has ${inRow.map((h) => h.kind).join(', ')} in the origin of ${name}: run add start again`);
    paths.push(addedRel);
  }

  git(root, ['add', '--', ...paths]);
  git(root, ['commit', '-m', `add: ${rel}`, '--', ...paths]);
  return { committed: rel };
}

// ---------- CLI ----------

function parseArgs(argv) {
  const opts = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--replace') opts.replace = true;
    else if (a.startsWith('--')) opts[a.slice(2).replace(/-(\w)/g, (_, c) => c.toUpperCase())] = argv[++i];
    else opts._.push(a);
  }
  return opts;
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  const [cmd, target] = opts._;
  const root = opts.root ? path.resolve(opts.root) : DEFAULT_ROOT;
  try {
    if (cmd === 'start') {
      // The rules first: a wiki that has not picked its options copies nothing.
      const rules = printRules({ root, topic: 'redaction' });
      const people = readPeople(root);
      const r = addStart({ root, file: target, knowledgeArea: opts.knowledgeArea, origin: opts.origin, replace: opts.replace, name: opts.name });
      console.log(`Copied to ${r.path}${r.added ? `, fields in ${r.added}` : ''}`);
      if (r.hits.length) for (const h of r.hits) console.log(`  ${h.kind === 'name' ? 'swapped name for role' : `removed ${h.kind}`} ${h.in ? `in the ${h.in}` : `on line ${h.line}`}`);
      else console.log('  no known formats found');
      console.log(`Next: the wiki-redaction-agent reads ${r.path} and follows the rules that follow, then run add finish with its verdict.`);
      console.log(`\n----- Redaction rules for this wiki -----\n${rules}`);
      if (people) console.log(`----- People file: ${people.path} -----\n${people.text.trimEnd()}`);
    } else if (cmd === 'finish') {
      const r = addFinish({ root, source: target, verdict: opts.verdict, reason: opts.reason });
      console.log(r.committed ? `Committed ${r.committed}` : `Held at ${r.held}: not committed. A person decides what happens to it.`);
    } else {
      console.log('Usage: add.mjs start <file> --knowledge-area <name> [--origin <where>] [--replace | --name <new name>]\n       add.mjs finish <path> --verdict clean|hold [--reason "<why>"]');
      process.exitCode = cmd ? 1 : 0;
    }
  } catch (e) {
    if (!e.userFacing) throw e;
    console.error(`add: ${e.message}`);
    process.exitCode = 1;
  }
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) main();

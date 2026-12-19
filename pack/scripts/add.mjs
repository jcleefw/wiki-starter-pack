#!/usr/bin/env node
// The add step: a source enters a scope.
//
//   node scripts/add.mjs start <file> --scope <name> [--origin <where it came from>] [--replace]
//     Copies the file into scopes/<name>/sources/, adds front matter and replaces
//     known private formats with [removed: <kind>]. Nothing is committed yet.
//     Next, the redaction-checker agent reads the copy for names and context.
//
//   node scripts/add.mjs finish <path> --verdict clean
//     The gate. Runs the patterns again and checks the front matter, then commits
//     the source alone.
//
//   node scripts/add.mjs finish <path> --verdict hold --reason "<why>"
//     Moves the source to scopes/<name>/held/, which git ignores, so it cannot be
//     committed by accident. A person decides what happens to it.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { DEFAULT_ROOT, loadConfig, formatTimestamp, parseFrontMatter, toPosix } from './lib.mjs';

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
  { kind: 'secret', re: /(?<=\b(?:api[_-]?key|secret|token|password|passwd)\b["']?\s*[:=]\s*["']?)[^\s"',;]{6,}/gi },
  { kind: 'email', re: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g },
  { kind: 'phone', re: /\+\d[\d ().-]{7,}\d/g },
];

const placeholder = (kind) => `[removed: ${kind}]`;
const lineOf = (text, index) => text.slice(0, index).split('\n').length;

// Replaces every pattern match with a placeholder.
// Returns the new text and one hit per match: { kind, line } in the original text.
export function redact(text) {
  const hits = [];
  let out = text;
  for (const { kind, re } of PATTERNS) {
    out = out.replace(re, (match, ...rest) => {
      const offset = rest.find((x) => typeof x === 'number');
      hits.push({ kind, line: lineOf(out, offset) });
      return placeholder(kind);
    });
  }
  return { text: out, hits: hits.sort((a, b) => a.line - b.line) };
}

// ---------- Helpers ----------

export const SCOPE_NAME = /^[a-z0-9][a-z0-9-]*$/;

function fail(message) {
  const e = new Error(message);
  e.userFacing = true;
  throw e;
}

function git(root, args) {
  const r = spawnSync('git', args, { cwd: root, encoding: 'utf8' });
  if (r.status !== 0) fail(`git ${args.join(' ')}: ${(r.stderr || r.stdout).trim()}`);
  return r.stdout;
}

function scopeDir(root, scope) {
  if (!SCOPE_NAME.test(scope || '')) fail(`scope name "${scope}" must be lower case letters, digits and dashes`);
  const dir = path.join(root, 'scopes', scope);
  if (!fs.existsSync(path.join(dir, 'scope.json'))) fail(`no scope "${scope}": scopes/${scope}/scope.json is missing`);
  return dir;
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

// ---------- start ----------

export function addStart({ root = DEFAULT_ROOT, file, scope, origin = '', replace = false, now = new Date(), timeZone }) {
  const config = loadConfig(root);
  const dir = scopeDir(root, scope);
  if (!file || !fs.existsSync(file) || !fs.statSync(file).isFile()) fail(`no file at "${file}"`);
  if (path.extname(file).toLowerCase() !== '.md') fail('the seed adds Markdown files only: convert the file to .md first');

  const target = path.join(dir, 'sources', path.basename(file));
  if (path.resolve(file) === path.resolve(target)) fail('the file is already in sources/: add it from outside the scope');
  if (fs.existsSync(target) && !replace) fail(`${toPosix(path.relative(root, target))} exists: pass --replace to update it`);

  const zone = timeZone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  const { text, hits } = redact(fs.readFileSync(file, 'utf8'));
  const out = withFrontMatter(text, { added: formatTimestamp(now, config.timestamps.format, zone), origin });
  // Front matter goes in at the top, so every hit moves down by the lines it added.
  const shift = out.split('\n').length - text.split('\n').length;

  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, out);
  return { path: toPosix(path.relative(root, target)), hits: hits.map((h) => ({ ...h, line: h.line + shift })) };
}

// ---------- finish ----------

export function addFinish({ root = DEFAULT_ROOT, source, verdict, reason = '' }) {
  const rel = toPosix(path.normalize(source || ''));
  const m = rel.match(/^scopes\/([^/]+)\/sources\/([^/]+\.md)$/);
  if (!m) fail('give the path add start printed: scopes/<scope>/sources/<file>.md');
  const [, scope, name] = m;
  const dir = scopeDir(root, scope);
  const full = path.join(root, rel);
  if (!fs.existsSync(full)) fail(`no file at ${rel}`);

  if (verdict === 'hold') {
    if (!reason.trim()) fail('a hold needs --reason, so the person deciding knows why');
    const heldDir = path.join(dir, 'held');
    fs.mkdirSync(heldDir, { recursive: true });
    fs.renameSync(full, path.join(heldDir, name));
    fs.appendFileSync(path.join(heldDir, 'HELD.md'), `- ${name}: ${reason.trim()}\n`);
    return { held: toPosix(path.join('scopes', scope, 'held', name)) };
  }
  if (verdict !== 'clean') fail('--verdict must be clean or hold');

  const text = fs.readFileSync(full, 'utf8');
  const left = redact(text).hits;
  if (left.length) fail(`${rel} still has ${left.map((h) => `${h.kind} on line ${h.line}`).join(', ')}: run add start again`);
  const { data, error } = parseFrontMatter(text);
  if (error || !data?.added) fail(`${rel} has no "added" in its front matter: run add start again`);

  git(root, ['add', '--', rel]);
  git(root, ['commit', '-m', `add: ${rel}`, '--', rel]);
  return { committed: rel };
}

// ---------- CLI ----------

function parseArgs(argv) {
  const opts = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--replace') opts.replace = true;
    else if (a.startsWith('--')) opts[a.slice(2)] = argv[++i];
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
      const r = addStart({ root, file: target, scope: opts.scope, origin: opts.origin, replace: opts.replace });
      console.log(`Copied to ${r.path}`);
      if (r.hits.length) for (const h of r.hits) console.log(`  removed ${h.kind} on line ${h.line}`);
      else console.log('  no known formats found');
      console.log(`Next: the redaction-checker agent reads ${r.path}, then run add finish with its verdict.`);
    } else if (cmd === 'finish') {
      const r = addFinish({ root, source: target, verdict: opts.verdict, reason: opts.reason });
      console.log(r.committed ? `Committed ${r.committed}` : `Held at ${r.held}: not committed. A person decides what happens to it.`);
    } else {
      console.log('Usage: add.mjs start <file> --scope <name> [--origin <where>] [--replace]\n       add.mjs finish <path> --verdict clean|hold [--reason "<why>"]');
      process.exitCode = cmd ? 1 : 0;
    }
  } catch (e) {
    if (!e.userFacing) throw e;
    console.error(`add: ${e.message}`);
    process.exitCode = 1;
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) main();

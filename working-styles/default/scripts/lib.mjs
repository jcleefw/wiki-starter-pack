// Shared helpers for the working-style scripts. No dependencies: Node built-ins only.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

// Runs git in a folder. Throws with git's own message when it fails.
export function git(cwd, args) {
  // quotePath off: paths with non-ASCII letters come back as written, not escaped.
  const r = spawnSync('git', ['-c', 'core.quotePath=false', ...args], { cwd, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (r.status !== 0) throw new Error(`git ${args.join(' ')}: ${(r.stderr || r.stdout).trim()}`);
  return r.stdout;
}
export const gitLines = (cwd, args) => git(cwd, args).split('\n').filter(Boolean);

export const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
export const DEFAULT_ROOT = path.resolve(SCRIPT_DIR, '..', '..', '..'); // working-styles/<user>/scripts -> repo root

// The keyword table shown at start-up. "discuss" comes first.
export const DEFAULT_KEYWORDS = [
  { word: 'discuss', meaning: 'talk a change through, no file is written until the user says "go"' },
  { word: 'proof', meaning: 'show the evidence, change nothing' },
  { word: 'clear?', meaning: 'play back my understanding as bullets' },
];
export const toPosix = (p) => p.split(path.sep).join('/');

export function readText(file) {
  return fs.readFileSync(file, 'utf8');
}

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

export function isDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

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

// Reads the small YAML subset used in front matter: `key: value`, `key:` + `- item` lists.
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

export function loadPages(root) {
  const dir = path.join(root, 'wiki', 'pages');
  return walk(dir)
    .filter((f) => f.endsWith('.md') && toPosix(path.relative(dir, f)) !== 'index.md')
    .map((file) => {
      const text = readText(file);
      return { file, rel: toPosix(path.relative(dir, file)), text, ...parseFrontMatter(text) };
    });
}

// Shared helpers for the wiki scripts. No dependencies: Node built-ins only.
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

// Page types come from project/config.json. These defaults apply when the file is absent (a fresh project, test fixtures).
// The pack's types. A project adds its main entity type to project/config.json once it knows it, for example
// { folder: 'vendors', type: 'vendor', heading: 'Vendors', perGuide: true, template: 'entity' }.
// template names the file in wiki/schema/templates/ (default: the type name).
export const DEFAULT_PAGE_TYPES = [
  { folder: 'concepts', type: 'concept', heading: 'Concepts' },
  { folder: 'how-to', type: 'how-to', heading: 'How-to' },
  { folder: 'reference', type: 'reference', heading: 'Reference' },
  { folder: 'synthesis', type: 'synthesis', heading: 'Synthesis' },
];
// The keyword table shown at start-up. "discuss" comes first.
export const DEFAULT_KEYWORDS = [
  { word: 'discuss', meaning: 'talk a change through, no file is written until the user says "go"' },
  { word: 'proof', meaning: 'show the evidence, change nothing' },
  { word: 'clear?', meaning: 'play back my understanding as bullets' },
];
export const configPath = (root) => path.join(root, 'project', 'config.json');
export function loadConfig(root) {
  let cfg = {};
  try { cfg = JSON.parse(fs.readFileSync(configPath(root), 'utf8')); } catch { /* none: defaults */ }
  // master: the outside system that holds the original content (for example "Notion"). Empty means this repo is the master.
  // sourceNames: file name rules per source folder, [{ folder, pattern, code, hint, minDepth }]. Empty means lint checks no names.
  // headings: { hub, subpage, deviceTypes } H2 lists for the guide type's pages. Null means lint checks no headings.
  // codeStatePattern: a regex source for repo names that signal code state. Empty means none.
  return {
    pageTypes: cfg.pageTypes || DEFAULT_PAGE_TYPES, vendorWords: cfg.vendorWords || [], keywords: cfg.keywords || DEFAULT_KEYWORDS, master: cfg.master || '',
    sourceNames: cfg.sourceNames || [], headings: cfg.headings || null, codeStatePattern: cfg.codeStatePattern || '',
  };
}
// The folder that holds one page set per guide (the type marked perGuide). Null when no type is.
export const guideFolder = (root) => loadConfig(root).pageTypes.find((t) => t.perGuide)?.folder ?? null;

// <repo>/<path>. Spaces allowed in the path (page titles); no commit hash.
export const SOURCE_RE = /^[A-Za-z0-9._-]+\/[^@\n]*[^\s@/]$/;

// "Minimum Reserve Level" -> "minimum-reserve-level". Page file names use this.
export function slugify(title) {
  return title.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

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

// Blanks out fenced code blocks and inline code, keeping line numbers.
export function stripCode(text) {
  let fence = null;
  return text.split('\n').map((line) => {
    const m = line.match(/^\s*(`{3,}|~{3,})/);
    if (m) {
      if (!fence) { fence = m[1][0]; return ''; }
      if (m[1][0] === fence) { fence = null; return ''; }
    }
    if (fence) return '';
    return line.replace(/`[^`]*`/g, '');
  }).join('\n');
}

function eachLine(text, fn) {
  text.split('\n').forEach((line, i) => fn(line, i + 1));
}

export function findWikilinks(text) {
  const out = [];
  eachLine(text, (line, n) => {
    for (const m of line.matchAll(/\[\[([^\]|#\\]*)(#[^\]|\\]*)?(\\?\|[^\]]*)?\]\]/g)) {
      out.push({ target: m[1].trim(), line: n });
    }
  });
  return out;
}

export function findMdLinks(text) {
  const out = [];
  eachLine(text, (line, n) => {
    for (const m of line.matchAll(/\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)) {
      out.push({ href: m[1], line: n });
    }
  });
  return out;
}

export const isExternal = (href) => /^[a-z][a-z0-9+.-]*:/i.test(href) || href.startsWith('#');

export function findFootnotes(text) {
  const refs = [];
  const defs = new Set();
  const dups = [];
  eachLine(text, (line, n) => {
    const def = line.match(/^\[\^([^\]\s]+)\]:/);
    if (def) {
      if (defs.has(def[1])) dups.push({ id: def[1], line: n });
      defs.add(def[1]);
    }
    for (const m of line.matchAll(/\[\^([^\]\s]+)\](?!:)/g)) refs.push({ id: m[1], line: n });
  });
  return { refs, defs, dups };
}

// The base patterns (wiki/schema/redaction-patterns.json) plus a project's own (project/redaction-extras.json).
// An extra with the name of a base pattern replaces it, so a project can widen "phone number" for its locale.
export function loadRedaction(root) {
  const local = path.join(root, 'wiki', 'schema', 'redaction-patterns.json');
  const file = fs.existsSync(local) ? local : path.join(DEFAULT_ROOT, 'wiki', 'schema', 'redaction-patterns.json');
  const cfg = JSON.parse(readText(file));
  let extra = {};
  try { extra = JSON.parse(readText(path.join(root, 'project', 'redaction-extras.json'))); } catch { /* none */ }
  const own = extra.patterns || [];
  const merged = [...cfg.patterns.filter((p) => !own.some((o) => o.name === p.name)), ...own];
  return {
    patterns: merged.map((p) => {
      const flags = (p.flags || '').includes('g') ? p.flags : `${p.flags || ''}g`;
      return { name: p.name, re: new RegExp(p.pattern, flags) };
    }),
    allow: [...(cfg.allow || []), ...(extra.allow || [])],
  };
}

export function scanRedaction(text, redaction) {
  const hits = [];
  eachLine(text, (line, n) => {
    for (const p of redaction.patterns) {
      for (const m of line.matchAll(p.re)) {
        if (redaction.allow.some((a) => m[0].includes(a))) continue;
        hits.push({ name: p.name, line: n });
      }
    }
  });
  return hits;
}

// A vendor's own page (pages/vendors/<v>/<v>.md) may keep an approved support contact under "## Contacts".
// Returns the line numbers of that section, or an empty set for any other page.
export function contactsLines(text, file) {
  const lines = new Set();
  if (!/\/pages\/vendors\/([^/]+)\/\1\.md$/.test(String(file).split(path.sep).join('/'))) return lines;
  let inside = false;
  eachLine(text, (line, n) => {
    if (/^## /.test(line)) inside = /^## Contacts\s*$/.test(line);
    else if (inside) lines.add(n);
  });
  return lines;
}

export const sourcesPath = (root) => path.join(root, 'project', 'sources.json');

export function loadSources(root) {
  const file = sourcesPath(root);
  if (!fs.existsSync(file)) return null;
  return JSON.parse(readText(file));
}

// Where the kind folders live on disk, and the same as a repo-relative prefix ("project/raw/" or "").
export const rawDir = (root) => path.join(root, rawRoot(loadSources(root)));
export const rawPrefix = (root) => { const r = rawRoot(loadSources(root)); return r ? `${r}/` : ''; };

export const workspaceRepo = (sources) => sources?.workspace?.repo || 'workspace';

// Ignore list entries are path prefixes at any depth: "wiki/", "contracts/private/".
export function makeIgnore(sources) {
  const list = (sources?.ignore || []).map((e) => e.replace(/\/?$/, '/'));
  return (relPath) => list.some((e) => `${relPath}/`.startsWith(e));
}

// A workspace file is a source when it sits in a known kind's folder and is not ignored.
// Kind folders sit under `rawRoot` from sources.json ("project/raw" here, "" for a flat layout).
export const rawRoot = (sources) => String(sources?.rawRoot ?? '').replace(/^\/+|\/+$/g, '');

// The path under the raw root, or null when the file is outside it.
export function underRaw(sources, relPath) {
  const base = rawRoot(sources);
  if (!base) return relPath;
  return relPath.startsWith(`${base}/`) ? relPath.slice(base.length + 1) : null;
}

export function makeIsSource(sources) {
  const kinds = sources?.kinds || {};
  const isIgnored = makeIgnore(sources);
  return (relPath) => {
    const r = underRaw(sources, relPath);
    return r !== null && r.includes('/') && r.split('/')[0] in kinds && !isIgnored(relPath);
  };
}

// "<repo>/<path>" -> where that file lives on disk.
// cloned is false when the citation names an outside source that is not synced yet.
export function resolveCitation(root, sources, citation) {
  const slash = citation.indexOf('/');
  const repo = citation.slice(0, slash);
  const rel = citation.slice(slash + 1);
  if (repo === workspaceRepo(sources)) return { repo, rel, abs: path.join(root, rel), known: true, cloned: true };
  const outside = (sources?.outsideSources || []).find((s) => s.name === repo);
  if (!outside) return { repo, rel, abs: null, known: false, cloned: false };
  const dir = path.join(root, outside.path);
  return { repo, rel, abs: path.join(dir, rel), known: true, cloned: fs.existsSync(dir) };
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

export function buildIndex(pages, pageTypes = DEFAULT_PAGE_TYPES) {
  const out = [
    '# Index',
    '',
    'Every page in the wiki, with its one-line summary.',
    '',
    'Built by `working-styles/default/scripts/build-index.mjs`. Do not edit by hand.',
    '',
  ];
  for (const { type, heading } of pageTypes) {
    out.push(`## ${heading}`, '');
    const list = pages
      .filter((p) => p.data && p.data.type === type && typeof p.data.title === 'string' && p.data.title)
      .sort((a, b) => a.data.title.localeCompare(b.data.title, 'en'));
    if (!list.length) out.push('_None yet._');
    for (const p of list) {
      const summary = typeof p.data.summary === 'string' ? p.data.summary : '';
      const internal = p.data.internal === true ? ' _(internal)_' : '';
      out.push(`- [[${path.basename(p.file, '.md')}|${p.data.title}]] — ${summary}${internal}`);
    }
    out.push('');
  }
  return out.join('\n');
}

// ---- gaps.md: the page questions are generated, the rest is written by hand ----
export const GAPS_START = '<!-- gaps:start (generated by working-styles/default/scripts/build-gaps.mjs, do not edit between the markers) -->';
export const GAPS_END = '<!-- gaps:end -->';
const GAPS_HEAD = [
  '# Gaps',
  '',
  'Everything unresolved about vendor content, in one place.',
  '',
  '- **Page questions** are generated from each page\'s "Open questions" section. Fix them on the page, not here.',
  '- **Other items** are written by hand, one line each: `- [tag] page or topic: what is unresolved`. Tags: `question`, `contradiction`, `notion-fix`, `ruling`. Remove a line when it is settled.',
  '',
  '## Page questions',
  '',
].join('\n');

// The bullets under "## Open questions" on a page, without footnote marks and wikilinks.
export function openQuestions(body) {
  const out = [];
  let on = false;
  for (const line of String(body ?? '').split('\n')) {
    if (/^## /.test(line)) { on = /^## Open questions\s*$/.test(line); continue; }
    if (on && /^\s*[-*] /.test(line)) out.push(line.replace(/\s+$/, ''));
  }
  return out.map((l) => l
    .replace(/\s*\[\^[^\]]+\]/g, '')
    .replace(/\[\[[^\]|]+\|([^\]]+)\]\]/g, '$1')
    .replace(/\[\[([^\]]+)\]\]/g, '$1'));
}

// The whole gaps.md: the generated block rebuilt from the pages, the hand-written rest kept as it is.
export function buildGaps(pages, current = '') {
  const blocks = [];
  for (const p of [...pages].sort((a, b) => a.rel.localeCompare(b.rel, 'en'))) {
    if (!p.data) continue;
    const qs = openQuestions(p.body);
    if (qs.length) blocks.push(`### \`${path.basename(p.file, '.md')}\``, '', ...qs, '');
  }
  const generated = `${GAPS_START}\n${blocks.length ? blocks.join('\n') : '_None._\n'}${GAPS_END}`;
  const text = String(current ?? '');
  const a = text.indexOf(GAPS_START);
  const b = text.indexOf(GAPS_END);
  if (a >= 0 && b > a) return `${text.slice(0, a)}${generated}${text.slice(b + GAPS_END.length)}`;
  return `${GAPS_HEAD}${generated}\n\n## Other items\n\n_None yet._\n`;
}

// The long words (5+ letters) of a text, footnotes, links and dates stripped. Used to compare two lines by meaning.
export const contentWords = (raw) => new Set(String(raw)
  .replace(/\[\^[^\]]+\]/g, ' ').replace(/\[\[[^\]]*\]\]/g, ' ').replace(/\[[^\]]*\]\([^)]*\)/g, ' ')
  .replace(/\b\d{4}-\d{2}-\d{2}\b/g, ' ').toLowerCase().match(/[a-z0-9_]{5,}/g) || []);

// Share of words two sets have in common: 0 (nothing) to 1 (the same).
export function jaccard(a, b) {
  const shared = [...a].filter((x) => b.has(x)).length;
  const total = a.size + b.size - shared;
  return total ? shared / total : 0;
}

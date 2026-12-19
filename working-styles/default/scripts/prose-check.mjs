#!/usr/bin/env node
// Warns when a rewrite turns a bullet section into a paragraph (AGENTS.md, "Where the style bends": facts are bullets or one-fact sentences).
//   prose-check.mjs --pages <page>... [--json] [--root <workspace>]
// It compares each page with its last commit, section by section (a heading and the lines under it).
// A section is flagged when the old text had 2 or more bullets, the new text has fewer, and the new text holds a paragraph of 3 or more sentences.
// A paragraph is consecutive plain lines: no bullets, no table rows, no footnote definitions, no headings.
// A warning only. A regex cannot judge whether a paragraph reads better, so some flags are fine rewrites. It never blocks a commit.
// Exit code: 0 always (2 = bad arguments).
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_ROOT, git, parseFrontMatter, readText, toPosix } from './lib.mjs';

export const MIN_BULLETS = 2;
export const MIN_SENTENCES = 3;

// Split a page body into { name, bullets, paragraphs } per heading. Code and footnote definitions are skipped.
export function parts(body) {
  const out = [];
  let cur = { name: '(top)', bullets: 0, paragraphs: [] };
  let para = [];
  let fence = false;
  const endPara = () => { if (para.length) cur.paragraphs.push(para.join(' ')); para = []; };
  for (const line of String(body).split('\n')) {
    if (/^```/.test(line)) { fence = !fence; endPara(); continue; }
    if (fence) continue;
    const h = /^#{2,6}\s+(.*?)\s*$/.exec(line);
    if (h) { endPara(); out.push(cur); cur = { name: h[1], bullets: 0, paragraphs: [] }; continue; }
    if (/^\s*[-*]\s+\S/.test(line)) { endPara(); cur.bullets++; continue; }
    if (/^\s*\|/.test(line) || /^\[\^[^\]]+\]:/.test(line) || line.trim() === '' || /^\s*</.test(line)) { endPara(); continue; }
    para.push(line.trim());
  }
  endPara();
  out.push(cur);
  return out;
}

// Sentences in a paragraph: a full stop, question or exclamation mark followed by a space and a capital, bullet-free.
export function sentences(text) {
  const t = text
    .replace(/`[^`]*`/g, 'x')
    .replace(/\[\[[^\]|]*\|([^\]]*)\]\]/g, '$1')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[\^[^\]]*\]/g, '')
    .replace(/\b(e\.g|i\.e|etc|vs)\./gi, '$1');
  return (t.match(/[.!?](\s|$)/g) ?? []).length;
}

// Sections of `after` that were bullets in `before` and are now a paragraph of 3 or more sentences.
export function proseTurns(before, after) {
  const old = new Map(parts(before).map((s) => [s.name, s]));
  const out = [];
  for (const s of parts(after)) {
    const o = old.get(s.name);
    if (!o || o.bullets < MIN_BULLETS || s.bullets >= o.bullets) continue;
    const long = s.paragraphs.map(sentences).filter((n) => n >= MIN_SENTENCES);
    if (long.length) out.push({ section: s.name, bulletsBefore: o.bullets, bulletsAfter: s.bullets, sentences: Math.max(...long) });
  }
  return out;
}

const bodyOf = (text) => parseFrontMatter(text).body ?? text;

export function proseCheck({ root = DEFAULT_ROOT, pages = [] } = {}) {
  root = path.resolve(root);
  const out = [];
  for (const page of pages) {
    const rel = toPosix(page).replace(/^.*?(wiki\/pages\/)/, '$1');
    const file = path.join(root, rel);
    let after;
    try { after = readText(file); } catch { continue; }
    let before;
    try { before = git(root, ['show', `HEAD:${rel}`]); } catch { continue; }
    for (const t of proseTurns(bodyOf(before), bodyOf(after))) out.push({ page: rel, ...t });
  }
  return out;
}

export function format(flags) {
  return flags.map((f) => `${f.page} "${f.section}": ${f.bulletsBefore} bullets became ${f.bulletsAfter} bullets and a paragraph of ${f.sentences} sentences`).join('\n');
}

export function main(argv) {
  let root = DEFAULT_ROOT;
  let json = false;
  const pages = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--root') root = path.resolve(argv[++i]);
    else if (a === '--json') json = true;
    else if (a === '--pages') { while (argv[i + 1] && !argv[i + 1].startsWith('--')) pages.push(argv[++i]); }
    else { console.error(`Unknown option ${a}`); return 2; }
  }
  const flags = proseCheck({ root, pages });
  if (json) console.log(JSON.stringify(flags, null, 2));
  else console.log(flags.length ? format(flags) : 'No bullets turned into prose.');
  return 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main(process.argv.slice(2));
}

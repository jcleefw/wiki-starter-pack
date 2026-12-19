#!/usr/bin/env node
// Finds page sections that read as a diary instead of the state of today (writing-rules.md §2).
//   diary-check.mjs [--pages <page>...] [--json] [--root <workspace>]
//     No --pages: every page under wiki/pages. A page is a path, or a name under wiki/pages.
// A section is flagged when a bullet list in it does one of these:
//   date order   4 or more dated bullets in a row, each with a date on or after the one before
//   said         4 or more bullets that report a conversation ("said", "replied", "confirmed" ...)
//   dated        only noted on a section flagged for another reason: 5 or more dated bullets, more than half
//   readings     2 or more bullets hold a clock time (12:05) or a timestamp, a raw reading
// Sections named Open questions, Tickets (or "<tool> tickets") and Contradictions are skipped: they are lists by design.
// The script only finds. The Page writer rewrites the flagged sections, and the Reviewer checks no fact was lost.
// Exit code: 0 = nothing flagged, 1 = something flagged, 2 = bad arguments.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_ROOT, loadPages, parseFrontMatter, readText, toPosix } from './lib.mjs';

const SKIP = /^(open questions|(\w+ )?tickets|contradictions)$/i;
const DATE = /\b(\d{4}-\d{2}-\d{2})\b/;
const SAID = /\b(said|says|replied|replies|confirmed|confirms|told|answered|answers)\b/i;
const CLOCK = /\b\d{1,2}:\d{2}(:\d{2})?\b/;

export const LIMITS = { run: 4, said: 4, dated: 5, readings: 2 };

// Bullets of one section: { line, text }. Footnote definitions and table rows are not bullets.
export function sections(body, firstLine) {
  const out = [];
  let cur = { name: '', bullets: [] };
  body.split('\n').forEach((text, i) => {
    const line = firstLine + i;
    const h = /^#{2,6}\s+(.*?)\s*$/.exec(text);
    if (h) { out.push(cur); cur = { name: h[1], bullets: [] }; return; }
    if (/^\s*[-*]\s+\S/.test(text) && !/^\[\^/.test(text)) cur.bullets.push({ line, text: text.trim() });
  });
  out.push(cur);
  return out.filter((s) => s.bullets.length);
}

export function checkSection(bullets) {
  const reasons = [];
  const dated = bullets.map((b) => DATE.exec(b.text)?.[1] ?? null);

  let best = 0;
  let run = 0;
  let prev = null;
  for (const d of dated) {
    if (!d) { run = 0; prev = null; continue; }
    run = prev && d >= prev ? run + 1 : 1;
    prev = d;
    best = Math.max(best, run);
  }
  if (best >= LIMITS.run) reasons.push(`date order: ${best} dated bullets in a row run oldest to newest`);

  const said = bullets.filter((b) => SAID.test(b.text)).length;
  if (said >= LIMITS.said) reasons.push(`said: ${said} bullets report a conversation, not an outcome`);

  const clocks = bullets.filter((b) => CLOCK.test(b.text)).length;
  if (clocks >= LIMITS.readings) reasons.push(`readings: ${clocks} bullets hold a clock time or raw reading`);

  // Many dates alone are not a diary: a status list has "as of" dates. It is only a note on a section flagged for another reason.
  const count = dated.filter(Boolean).length;
  if (reasons.length && count >= LIMITS.dated && count > bullets.length / 2) reasons.push(`dated: ${count} of ${bullets.length} bullets carry a date`);
  return reasons;
}

export function diaryCheck({ root = DEFAULT_ROOT, pages = [] } = {}) {
  root = path.resolve(root);
  const dir = path.join(root, 'wiki', 'pages');
  const want = new Set(pages.map((p) => toPosix(p).replace(/^.*wiki\/pages\//, '').replace(/\.md$/, '')));
  const flags = [];
  for (const p of loadPages(root)) {
    if (want.size && !want.has(p.rel.replace(/\.md$/, '')) && ![...want].some((w) => !w.includes('/') && p.rel.endsWith(`/${w}.md`))) continue;
    const text = readText(p.file);
    const body = parseFrontMatter(text).body ?? text;
    const offset = text.split('\n').length - body.split('\n').length + 1;
    for (const s of sections(body, offset)) {
      if (SKIP.test(s.name)) continue;
      const reasons = checkSection(s.bullets);
      if (reasons.length) {
        flags.push({ page: toPosix(path.relative(root, p.file)), section: s.name || '(top)', reasons, lines: s.bullets.map((b) => b.line) });
      }
    }
  }
  return flags;
}

export function format(flags) {
  return flags.map((f) => `${f.page} → "${f.section}" (lines ${f.lines[0]}–${f.lines.at(-1)})\n${f.reasons.map((r) => `  - ${r}`).join('\n')}`).join('\n');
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
  const flags = diaryCheck({ root, pages });
  if (json) console.log(JSON.stringify(flags, null, 2));
  else console.log(flags.length ? format(flags) : 'No diary sections.');
  return flags.length ? 1 : 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main(process.argv.slice(2));
}

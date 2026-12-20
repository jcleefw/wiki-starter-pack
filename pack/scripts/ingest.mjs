#!/usr/bin/env node
// The ingest step: the sources that changed since the last ingest become page changes.
// The script does the mechanics. The agents work between start and finish.
//
//   node scripts/ingest.mjs start --knowledge-area <name>
//     Takes the knowledge area's lock and lists the committed sources that changed or were
//     removed since the last ingest, and the pages that cite them. Nothing changed
//     means no lock. Refuses while pages, index.md or log.md have uncommitted changes,
//     so a run never mixes in other work.
//
//   node scripts/ingest.mjs start --knowledge-area <name> --answer
//     The small run that saves an answer from the ask step. Takes the lock with no
//     sources. Only pages under pages/answers/ may change, and the reviewer checks
//     only the answer page, then finish works as in a full run.
//
//   node scripts/ingest.mjs start --knowledge-area <name> --fix
//     The small run that fixes pages when no source changed, such as a check finding
//     or a changed writing rule. Takes the lock with no sources. Any page may change,
//     and the reviewer checks only the changed pages.
//
//     A full run prints the changed sources in groups of at most ingest.groupSize, in file
//     name order, which is oldest first when names start with a date. The agents take one
//     group at a time.
//
//   node scripts/ingest.mjs footnotes --knowledge-area <name>
//     Renumbers the footnotes of each changed page in the order the text cites them, and
//     names any phrase that places a meeting by position, such as "a later meeting".
//
//   node scripts/ingest.mjs pages --knowledge-area <name>
//     Lists the pages the reviewer must read: changed since the last verdict, or all
//     changed pages when there is none yet.
//
//   node scripts/ingest.mjs verdict agree|block --knowledge-area <name>
//     The reviewer records its verdict on the changed pages exactly as they are now.
//
//   node scripts/ingest.mjs finish --knowledge-area <name> --summary "<one line>"
//     Refuses unless the reviewer agreed to the pages as they are now. Rebuilds
//     index.md and runs the checks. A problem keeps the lock: fix it and run finish
//     again. Clean: writes the log entry, marks the sources as read, commits the
//     knowledge area's pages, index, log and ingested.json, and releases the lock.
//
//   node scripts/ingest.mjs stop --knowledge-area <name>
//     Releases the lock without a commit. Page changes stay for a person to keep or discard.
//
// "Changed" compares each committed source with the version the last ingest read,
// kept in knowledge-areas/<name>/ingested.json. It holds content hashes, not commits, so a
// squash or rebase never makes a source look read or unread.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import {
  DEFAULT_ROOT, loadConfig, formatTimestamp, parseFrontMatter, parseFootnotes, renumberFootnotes, positionalPhrases, toPosix, walk, fail, git, knowledgeAreaDir,
} from './lib.mjs';
import { isSource } from './add.mjs';
import { checkWiki } from './check.mjs';
import { timeZoneOf } from './profile.mjs';

export const LOCK_FILE = '.ingest.json'; // git-ignored: the running ingest
export const STATE_FILE = 'ingested.json'; // committed: the version of each source the last ingest read
const INDEX_FILE = 'index.md';
const LOG_FILE = 'log.md';

// ---------- Git state ----------

// The committed files under a folder, as { path relative to root: blob hash }.
function committedFiles(root, relDir) {
  try {
    git(root, ['rev-parse', '--verify', '-q', 'HEAD']);
  } catch {
    return {}; // no commit yet
  }
  const out = {};
  for (const entry of git(root, ['ls-tree', '-r', '-z', 'HEAD', '--', `${relDir}/`]).split('\0').filter(Boolean)) {
    const [meta, file] = entry.split('\t');
    out[file] = meta.split(' ')[2];
  }
  return out;
}

// Uncommitted files under the given paths, new ones included, relative to root.
function uncommittedFiles(root, relPaths) {
  const parts = git(root, ['status', '--porcelain=v1', '-z', '--untracked-files=all', '--', ...relPaths]).split('\0');
  const out = [];
  for (let i = 0; i < parts.length; i++) {
    const entry = parts[i];
    if (!entry) continue;
    out.push(entry.slice(3));
    if (entry[0] === 'R' || entry[0] === 'C') i++; // the next part is the old name
  }
  return [...new Set(out)].sort();
}

const hashOf = (file) => (fs.existsSync(file) ? crypto.createHash('sha1').update(fs.readFileSync(file)).digest('hex') : 'deleted');

// ---------- Knowledge area files ----------

function paths(root, knowledgeArea) {
  const dir = knowledgeAreaDir(root, knowledgeArea);
  const rel = toPosix(path.relative(root, dir));
  return { dir, rel, lock: path.join(dir, LOCK_FILE), state: path.join(dir, STATE_FILE) };
}

function readJson(file, fallback) {
  return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : fallback;
}

const writeJson = (file, value) => fs.writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);

function readLock(p, knowledgeArea) {
  const lock = readJson(p.lock, null);
  if (!lock) fail(`no ingest of "${knowledgeArea}" is running: run ingest start first`);
  return lock;
}

// The changed pages of a knowledge area, each with the hash of its content now.
function pageHashes(root, p) {
  const out = {};
  for (const file of uncommittedFiles(root, [`${p.rel}/pages`])) out[file] = hashOf(path.join(root, file));
  return out;
}

// The pages whose footnotes cite any of the given sources (paths relative to the knowledge area).
function citingPages(p, sources) {
  const wanted = new Set(sources);
  const out = [];
  for (const file of walk(path.join(p.dir, 'pages')).filter((f) => f.endsWith('.md'))) {
    const { defs } = parseFootnotes(fs.readFileSync(file, 'utf8'));
    if (defs.some((d) => wanted.has(d.target))) out.push(toPosix(path.relative(p.dir, file)));
  }
  return out;
}

const sameHashes = (a = {}, b = {}) => JSON.stringify(Object.entries(a).sort()) === JSON.stringify(Object.entries(b).sort());

// ---------- Index and log ----------

// index.md lists every page by folder, with its title and one-line summary. Scripts write it, never a person.
export function buildIndex(knowledgeAreaRoot) {
  const groups = new Map();
  for (const file of walk(path.join(knowledgeAreaRoot, 'pages')).filter((f) => f.endsWith('.md'))) {
    const rel = toPosix(path.relative(knowledgeAreaRoot, file));
    const parts = rel.split('/');
    const group = parts.length > 2 ? parts[1] : 'pages';
    const { data } = parseFrontMatter(fs.readFileSync(file, 'utf8'));
    const title = String(data?.title || path.basename(file, '.md')).replace(/([[\]])/g, '\\$1');
    const summary = String(data?.summary || '').trim();
    if (!groups.has(group)) groups.set(group, []);
    groups.get(group).push(`- [${title}](${rel})${summary ? `: ${summary}` : ''}`);
  }
  const lines = ['# Index', '', 'Written by `ingest.mjs finish`. Do not edit it by hand.', ''];
  if (!groups.size) lines.push('No pages yet.', '');
  for (const [group, items] of [...groups].sort(([a], [b]) => a.localeCompare(b))) lines.push(`## ${group}`, '', ...items, '');
  return lines.join('\n');
}

// A log entry names files as code, not links, so a later move never breaks the log.
function logEntry({ stamp, summary, sources, removed, pages }) {
  const list = (xs) => xs.map((x) => `\`${x}\``).join(', ');
  const lines = [`## ${stamp}`, '', summary, ''];
  if (sources.length) lines.push(`- Sources read: ${list(sources)}`);
  if (removed.length) lines.push(`- Sources removed: ${list(removed)}`);
  lines.push(`- Pages changed: ${pages.length ? list(pages) : 'none'}`);
  return `${lines.join('\n')}\n`;
}

const LOG_HEAD = '# Log\n\nWritten by `ingest.mjs finish`, newest last. Do not edit it by hand.\n';

// ---------- start ----------

export function ingestStart({ root = DEFAULT_ROOT, knowledgeArea, answer = false, fix = false, now = new Date(), timeZone }) {
  const p = paths(root, knowledgeArea);
  if (fs.existsSync(p.lock)) fail(`an ingest of "${knowledgeArea}" started at ${readJson(p.lock, {}).started} is still running: finish it, or run ingest stop`);
  const dirty = uncommittedFiles(root, [`${p.rel}/pages`, `${p.rel}/${INDEX_FILE}`, `${p.rel}/${LOG_FILE}`, `${p.rel}/${STATE_FILE}`]);
  if (dirty.length) fail(`uncommitted changes the ingest would mix in: ${dirty.join(', ')}. Commit or discard them first`);

  const zone = timeZone || timeZoneOf(root);
  const started = formatTimestamp(now, loadConfig(root).timestamps.format, zone);
  if (answer && fix) fail('--answer and --fix are two kinds of run: give one');
  if (answer || fix) {
    const kind = answer ? 'answer' : 'fix';
    writeJson(p.lock, { knowledgeArea, started, kind, sources: {}, removed: [] });
    return { kind, started };
  }

  const inKnowledgeArea = (file) => toPosix(path.relative(p.rel, file));
  const committed = {};
  for (const [file, blob] of Object.entries(committedFiles(root, `${p.rel}/sources`))) {
    if (isSource(file)) committed[inKnowledgeArea(file)] = blob;
  }
  const read = readJson(p.state, {});
  const sources = Object.keys(committed).filter((f) => read[f] !== committed[f]).sort();
  const removed = Object.keys(read).filter((f) => !(f in committed)).sort();
  const uncommitted = uncommittedFiles(root, [`${p.rel}/sources`]).map(inKnowledgeArea);
  if (!sources.length && !removed.length) return { nothing: true, uncommitted };

  writeJson(p.lock, { knowledgeArea, started, sources: Object.fromEntries(sources.map((f) => [f, committed[f]])), removed });
  const size = loadConfig(root).ingest.groupSize;
  const groups = [];
  for (let i = 0; i < sources.length; i += size) groups.push(sources.slice(i, i + size));
  return { started, sources, groups, removed, pages: citingPages(p, [...sources, ...removed]), uncommitted };
}

// ---------- footnotes and pages ----------

export function ingestFootnotes({ root = DEFAULT_ROOT, knowledgeArea }) {
  const p = paths(root, knowledgeArea);
  readLock(p, knowledgeArea);
  const changed = [];
  const positional = [];
  for (const file of Object.keys(pageHashes(root, p))) {
    const abs = path.join(root, file);
    if (!fs.existsSync(abs) || !file.endsWith('.md')) continue;
    const before = fs.readFileSync(abs, 'utf8');
    const after = renumberFootnotes(before);
    if (after !== before) { fs.writeFileSync(abs, after); changed.push(file); }
    for (const f of positionalPhrases(after)) positional.push(`${file}:${f.line} "${f.phrase}"`);
  }
  return { changed, positional };
}

export function ingestPages({ root = DEFAULT_ROOT, knowledgeArea }) {
  const p = paths(root, knowledgeArea);
  const lock = readLock(p, knowledgeArea);
  const seen = lock.verdict?.pages || {};
  const now = pageHashes(root, p);
  return { pages: Object.keys(now).filter((f) => seen[f] !== now[f]).sort(), since: Boolean(lock.verdict) };
}

// ---------- verdict ----------

export function ingestVerdict({ root = DEFAULT_ROOT, knowledgeArea, verdict }) {
  const p = paths(root, knowledgeArea);
  const lock = readLock(p, knowledgeArea);
  if (!['agree', 'block'].includes(verdict)) fail('the verdict must be agree or block');
  const pages = pageHashes(root, p);
  if (!Object.keys(pages).length) fail('no page changed since start: there is nothing to review');
  writeJson(p.lock, { ...lock, verdict: { verdict, pages } });
  return { verdict, pages: Object.keys(pages) };
}

// ---------- finish ----------

export function ingestFinish({ root = DEFAULT_ROOT, knowledgeArea, summary, now = new Date(), timeZone }) {
  const p = paths(root, knowledgeArea);
  const lock = readLock(p, knowledgeArea);
  summary = String(summary ?? '').trim();
  if (!summary || summary.includes('\n')) fail('--summary must be one line that says what changed');

  const pages = pageHashes(root, p);
  if (lock.kind && !Object.keys(pages).length) fail(`no page changed in this ${lock.kind} run: change one, or run ingest stop`);
  if (lock.kind === 'answer') {
    const outside = Object.keys(pages).filter((f) => !f.startsWith(`${p.rel}/pages/answers/`));
    if (outside.length) fail(`saving an answer changes only pages/answers/: ${outside.join(', ')}. Undo those, or run a full ingest`);
  }
  if (Object.keys(pages).length) {
    if (!lock.verdict) fail('the reviewer has not judged the changed pages: run the reviewer, then ingest verdict');
    if (lock.verdict.verdict !== 'agree') fail('the reviewer blocked the pages: fix them, then run the reviewer again');
    if (!sameHashes(lock.verdict.pages, pages)) fail('the pages changed after the review: run the reviewer again');
  }

  fs.writeFileSync(path.join(p.dir, INDEX_FILE), buildIndex(p.dir));
  const findings = checkWiki({ root, knowledgeArea });
  if (findings.length) {
    const e = new Error(`the checks found problems. The lock is kept: fix them and run finish again.\n${findings.map((f) => `  ${f.code}  ${f.file}:${f.line}  ${f.message}`).join('\n')}`);
    e.userFacing = true;
    throw e;
  }

  const zone = timeZone || timeZoneOf(root);
  const stamp = formatTimestamp(now, loadConfig(root).timestamps.format, zone);
  const inKnowledgeArea = (file) => toPosix(path.relative(p.rel, file));
  const logFile = path.join(p.dir, LOG_FILE);
  const saved = [logFile, p.state].map((f) => [f, fs.existsSync(f) ? fs.readFileSync(f) : null]);
  const before = fs.existsSync(logFile) ? fs.readFileSync(logFile, 'utf8').replace(/\n*$/, '\n') : LOG_HEAD;
  fs.writeFileSync(logFile, `${before}\n${logEntry({ stamp, summary, sources: Object.keys(lock.sources), removed: lock.removed, pages: Object.keys(pages).map(inKnowledgeArea) })}`);

  const read = readJson(p.state, {});
  for (const f of lock.removed) delete read[f];
  Object.assign(read, lock.sources);
  writeJson(p.state, Object.fromEntries(Object.entries(read).sort(([a], [b]) => a.localeCompare(b))));

  const files = [...Object.keys(pages), ...[INDEX_FILE, LOG_FILE, STATE_FILE].map((f) => `${p.rel}/${f}`)];
  try {
    git(root, ['add', '--', ...files]);
    git(root, ['commit', '-q', '-m', `${lock.kind || 'ingest'} ${knowledgeArea}: ${summary}`, '--', ...files]);
  } catch (e) {
    // A refused commit leaves no log entry and no read sources, so finish can run again.
    for (const [f, text] of saved) if (text === null) fs.rmSync(f, { force: true }); else fs.writeFileSync(f, text);
    git(root, ['reset', '-q', '--', ...files]);
    e.message = `the commit was refused. The lock is kept: fix the problem and run finish again.\n${e.message}`;
    throw e;
  }
  fs.rmSync(p.lock);
  return { committed: files };
}

// ---------- stop ----------

export function ingestStop({ root = DEFAULT_ROOT, knowledgeArea }) {
  const p = paths(root, knowledgeArea);
  readLock(p, knowledgeArea);
  fs.rmSync(p.lock);
  return { left: uncommittedFiles(root, [`${p.rel}/pages`]) };
}

// ---------- CLI ----------

function parseArgs(argv) {
  const opts = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--answer' || a === '--fix') opts[a.slice(2)] = true;
    else if (a.startsWith('--')) opts[a.slice(2).replace(/-(\w)/g, (_, c) => c.toUpperCase())] = argv[++i];
    else opts._.push(a);
  }
  return opts;
}

const USAGE = [
  'Usage: ingest.mjs start --knowledge-area <name> [--answer | --fix]',
  '       ingest.mjs footnotes --knowledge-area <name>',
  '       ingest.mjs pages --knowledge-area <name>',
  '       ingest.mjs verdict agree|block --knowledge-area <name>',
  '       ingest.mjs finish --knowledge-area <name> --summary "<one line>"',
  '       ingest.mjs stop --knowledge-area <name>',
].join('\n');

function printList(title, items) {
  if (!items.length) return;
  console.log(title);
  for (const x of items) console.log(`  ${x}`);
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  const [cmd, arg] = opts._;
  const root = opts.root ? path.resolve(opts.root) : DEFAULT_ROOT;
  const knowledgeArea = opts.knowledgeArea;
  try {
    if (cmd === 'start') {
      const r = ingestStart({ root, knowledgeArea, answer: opts.answer, fix: opts.fix });
      if (r.kind === 'answer') console.log(`Answer run for "${knowledgeArea}" started at ${r.started}. The lock is taken.\nNext: the page writer writes the answer page under pages/answers/.`);
      else if (r.kind === 'fix') console.log(`Fix run for "${knowledgeArea}" started at ${r.started}. The lock is taken.\nNext: the page writer fixes the named pages.`);
      else if (r.nothing) console.log(`Nothing changed in "${knowledgeArea}" since the last ingest. No lock taken.`);
      else {
        console.log(`Ingest of "${knowledgeArea}" started at ${r.started}. The lock is taken.`);
        if (r.groups.length > 1) r.groups.forEach((g, i) => printList(`Changed sources, group ${i + 1} of ${r.groups.length}:`, g));
        else printList('Changed sources:', r.sources);
        printList('Removed sources: their facts leave the pages.', r.removed);
        printList('Pages that cite them:', r.pages);
        console.log(r.groups.length > 1 ? 'Next: the fact finder reads group 1.' : 'Next: the fact finder reads the changed sources.');
      }
      printList('Not committed, so not read: add them with the add step first.', r.uncommitted);
    } else if (cmd === 'footnotes') {
      const r = ingestFootnotes({ root, knowledgeArea });
      if (r.changed.length) printList('Footnotes renumbered:', r.changed);
      else console.log('Footnotes already in order.');
      if (r.positional.length) {
        printList('DATES_ONLY_ON_DECISIONS: these name a meeting by its position. The page writer drops the phrase. Only a decision, commitment or question keeps a date. Then run footnotes again:', r.positional);
        process.exitCode = 1;
      }
    } else if (cmd === 'pages') {
      const r = ingestPages({ root, knowledgeArea });
      if (!r.pages.length) console.log('No page changed since the last verdict.');
      else printList(r.since ? 'Pages changed since the last verdict:' : 'Changed pages:', r.pages);
    } else if (cmd === 'verdict') {
      const r = ingestVerdict({ root, knowledgeArea, verdict: arg });
      console.log(`Verdict ${r.verdict} recorded for ${r.pages.length === 1 ? 'one page' : 'the changed pages'}.`);
    } else if (cmd === 'finish') {
      const r = ingestFinish({ root, knowledgeArea, summary: opts.summary });
      console.log(`Committed the ingest of "${knowledgeArea}". The lock is released.`);
      printList('Files:', r.committed);
    } else if (cmd === 'stop') {
      const r = ingestStop({ root, knowledgeArea });
      console.log(`Lock released for "${knowledgeArea}". Nothing was committed.`);
      printList('Page changes left for a person to keep or discard:', r.left);
    } else {
      console.log(USAGE);
      process.exitCode = cmd ? 1 : 0;
    }
  } catch (e) {
    if (!e.userFacing) throw e;
    console.error(`ingest: ${e.message}`);
    process.exitCode = 1;
  }
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) main();

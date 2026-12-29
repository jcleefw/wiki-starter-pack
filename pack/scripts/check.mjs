// The check step: reports what is wrong in a wiki's sources. Later parts add pages, footnotes and more.
// Reports only, never changes a file. Exits 1 when it finds a problem.
//   node scripts/check.mjs [--knowledge-area <name>]
//   PLACEHOLDER_BAD    text that starts "[removed" but is not [removed: <kind>], with a kind of lower case words
//   ADDED_ROW_MISSING  a source that is not Markdown has no row in sources/ADDED.md
//   ADDED_ROW_STALE    a row in sources/ADDED.md names a file that does not exist
//   TIMESTAMP_BAD      an added time, in ADDED.md or a Markdown source's front matter, that does not match timestamps.format
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_ROOT, loadConfig, isTimestamp, parseFrontMatter, readText, toPosix, walk } from './lib.mjs';
import { ADDED_FILE, readAdded, isSource } from './add.mjs';

const isMarkdown = (file) => path.extname(file).toLowerCase() === '.md';

// The knowledge areas to check: every folder under knowledge-areas/ with a knowledge-area.json, or only the one named.
export function knowledgeAreasOf(root, only) {
  const dir = path.join(root, 'knowledge-areas');
  const names = fs.existsSync(dir)
    ? fs.readdirSync(dir, { withFileTypes: true })
      .filter((e) => e.isDirectory() && fs.existsSync(path.join(dir, e.name, 'knowledge-area.json')))
      .map((e) => e.name)
      .sort()
    : [];
  if (only && !names.includes(only)) throw new Error(`no knowledge area "${only}" (a knowledge area is a folder in knowledge-areas/ with a knowledge-area.json)`);
  return only ? [only] : names;
}

// A removed value reads [removed: <kind>], and the kind is a few lower case words.
const PLACEHOLDER_START = /\[removed\b[^\]]*\]?/g;
const PLACEHOLDER_OK = /^\[removed: [a-z][a-z -]*\]$/;

function checkPlaceholders(add, rel, text) {
  text.replace(/\r\n/g, '\n').split('\n').forEach((line, i) => {
    for (const m of line.matchAll(PLACEHOLDER_START)) {
      if (!PLACEHOLDER_OK.test(m[0])) add('PLACEHOLDER_BAD', rel, i + 1, `"${m[0]}" should read [removed: <kind>]`);
    }
  });
}

function checkTimestamp(add, rel, line, value, format) {
  if (!isTimestamp(String(value), format)) add('TIMESTAMP_BAD', rel, line, `added "${value}" does not match ${format}`);
}

// A source keeps its own text, so only what add wrote is checked: the placeholders, the added times and the ADDED.md rows.
function checkSources(add, root, sourcesDir, format) {
  const files = walk(sourcesDir).filter(isSource);
  for (const file of files) {
    const text = readText(file);
    const rel = toPosix(path.relative(root, file));
    if (text.slice(0, 8192).includes('\0')) continue;
    checkPlaceholders(add, rel, text);
    // A Markdown source holds its added time in its own front matter. A source that has none was not put there by add.
    const added = isMarkdown(file) ? parseFrontMatter(text).data?.added : undefined;
    if (added !== undefined) checkTimestamp(add, rel, 2, added, format);
  }
  const rows = readAdded(sourcesDir);
  const addedRel = toPosix(path.relative(root, path.join(sourcesDir, ADDED_FILE)));
  const listed = new Set(rows.map((r) => r.file));
  const addedLines = rows.length ? readText(path.join(sourcesDir, ADDED_FILE)).split('\n') : [];
  for (const r of rows) {
    const line = addedLines.findIndex((l) => l.startsWith(`| ${r.file} |`)) + 1 || 1;
    checkTimestamp(add, addedRel, line, r.added, format);
  }
  // A Markdown source holds its added time in its own front matter, so it needs no row.
  for (const file of files.filter((f) => !isMarkdown(f))) {
    const name = toPosix(path.relative(sourcesDir, file));
    if (!listed.has(name)) add('ADDED_ROW_MISSING', addedRel, 1, `${name} has no row`);
  }
  for (const r of rows) {
    if (!fs.existsSync(path.join(sourcesDir, r.file))) add('ADDED_ROW_STALE', addedRel, 1, `row for ${r.file}, which does not exist`);
  }
}

// Runs every check and returns the findings, sorted by file and line.
export function checkWiki({ root = DEFAULT_ROOT, knowledgeArea } = {}) {
  const findings = [];
  const add = (code, file, line, message) => findings.push({ code, file, line, message });
  const names = knowledgeAreasOf(root, knowledgeArea);
  const format = names.length ? loadConfig(root).timestamps.format : '';
  for (const name of names) {
    checkSources(add, root, path.join(root, 'knowledge-areas', name, 'sources'), format);
  }
  return findings.sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line || a.code.localeCompare(b.code));
}

function main() {
  const argv = process.argv.slice(2);
  let knowledgeArea;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--knowledge-area') knowledgeArea = argv[++i];
    else { console.error(`check: unknown argument ${argv[i]}\nusage: node scripts/check.mjs [--knowledge-area <name>]`); process.exit(1); }
  }
  let findings;
  try {
    findings = checkWiki({ knowledgeArea });
  } catch (e) {
    console.error(`check: ${e.message}`);
    process.exit(1);
  }
  for (const f of findings) console.log(`${f.code}  ${f.file}:${f.line}  ${f.message}`);
  console.log(findings.length ? 'check: problems found' : 'check: clean');
  process.exit(findings.length ? 1 : 0);
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) main();

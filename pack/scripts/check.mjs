// The check step: footnotes, placeholders, front matter, links, timestamps, each knowledge area's
// decisions.md, the AGENTS.md map and the rule IDs.
// Reports only, never changes a page or source. It adds each refusal to the violation log (scripts/violations.mjs). Exits 1 when it finds a problem. A warning alone exits 0.
//   node scripts/check.mjs [--knowledge-area <name>]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import {
  DEFAULT_ROOT, loadConfig, readText, toPosix, walk,
  parseFrontMatter, parseFootnotes, isPathTarget, isTimestamp,
} from './lib.mjs';
import { logViolations } from './violations.mjs';
import { ADDED_FILE, readAdded, isSource } from './add.mjs';

// The fields every page's front matter must hold. Templates may add more.
export const PAGE_FIELDS = ['title', 'updated', 'summary'];

// HTML tags a page may use. Any other <…> is a template field left unfilled.
const HTML_TAGS = new Set([
  'a', 'b', 'br', 'code', 'details', 'div', 'em', 'hr', 'i', 'img', 'kbd', 'li', 'ol', 'p',
  'pre', 's', 'span', 'strong', 'sub', 'summary', 'sup', 'table', 'tbody', 'td', 'th', 'thead', 'tr', 'u', 'ul',
]);

const isMarkdown = (file) => path.extname(file).toLowerCase() === '.md';

// The knowledge areas to check: every folder under knowledge-areas/ with a knowledge-area.json, or only the one named.
export function knowledgeAreasOf(root, only) {
  const dir = path.join(root, 'knowledge-areas');
  if (!fs.existsSync(dir)) return [];
  const names = fs.readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isDirectory() && fs.existsSync(path.join(dir, e.name, 'knowledge-area.json')))
    .map((e) => e.name)
    .sort();
  if (only && !names.includes(only)) throw new Error(`no knowledge area "${only}" (a knowledge area is a folder in knowledge-areas/ with a knowledge-area.json)`);
  return only ? [only] : names;
}

// Each line of a body with code taken out: fenced blocks become empty lines, inline code becomes spaces.
// Line numbers stay as they were.
function proseLines(body) {
  let fence = false;
  return body.replace(/\r\n/g, '\n').split('\n').map((raw) => {
    if (/^\s*(```|~~~)/.test(raw)) { fence = !fence; return ''; }
    if (fence) return '';
    return raw.replace(/`[^`]*`/g, (m) => ' '.repeat(m.length));
  });
}

function checkFootnotes(add, rel, body, firstLine, knowledgeAreaRoot) {
  const { refs, defs } = parseFootnotes(body, firstLine);
  const defined = new Map();
  for (const d of defs) {
    if (defined.has(d.label)) add('FOOTNOTE_DUP', rel, d.line, `[^${d.label}] is defined twice`);
    defined.set(d.label, d);
    if (!isPathTarget(d.target)) {
      add('FOOTNOTE_NOT_PATH', rel, d.line, `[^${d.label}] must be one source path, such as sources/notes.md`);
    } else if (!fs.existsSync(path.join(knowledgeAreaRoot, d.target))) {
      add('FOOTNOTE_BROKEN', rel, d.line, `[^${d.label}] points to ${d.target}, which does not exist in this knowledge area`);
    }
  }
  const used = new Set();
  for (const r of refs) {
    used.add(r.label);
    if (!defined.has(r.label)) add('FOOTNOTE_MISSING', rel, r.line, `[^${r.label}] has no definition`);
  }
  for (const d of defs) if (!used.has(d.label)) add('FOOTNOTE_UNUSED', rel, d.line, `[^${d.label}] is defined but never cited`);
}

function checkPlaceholders(add, rel, lines, firstLine) {
  lines.forEach((line, i) => {
    const at = firstLine + i;
    for (const m of line.matchAll(/\[removed\b[^\]]*\]?/g)) {
      if (!/^\[removed: [a-z][a-z -]*\]$/.test(m[0])) {
        add('PLACEHOLDER_BAD', rel, at, `"${m[0]}" should read [removed: <kind>]`);
      }
    }
    for (const m of line.matchAll(/<([^<>\n]+)>/g)) {
      const inner = m[1].trim();
      if (/^[a-z][a-z0-9+.-]*:/i.test(inner)) continue; // an autolink, such as <https://…>
      const tag = inner.match(/^\/?([a-z][a-z0-9]*)\b/i);
      if (tag && HTML_TAGS.has(tag[1].toLowerCase())) continue;
      add('PLACEHOLDER_LEFT', rel, at, `template field ${m[0]} was not filled in`);
    }
  });
}

function checkLinks(add, rel, file, lines, firstLine) {
  lines.forEach((line, i) => {
    for (const m of line.matchAll(/(!?)\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)) {
      const target = m[2].replace(/^<|>$/g, '');
      if (/^[a-z][a-z0-9+.-]*:/i.test(target) || target.startsWith('#')) continue;
      const local = decodeURIComponent(target.split('#')[0]);
      const resolved = local.startsWith('/') ? null : path.resolve(path.dirname(file), local);
      if (!resolved || !fs.existsSync(resolved)) {
        add('LINK_BROKEN', rel, firstLine + i, `link to ${target} does not resolve`);
      }
    }
  });
}

function checkTimestamp(add, rel, line, field, value, format) {
  if (value === undefined || value === null || (Array.isArray(value) && !value.length)) return;
  if (!isTimestamp(String(value), format)) {
    add('TIMESTAMP_BAD', rel, line, `${field} "${value}" does not match ${format}`);
  }
}

function checkPage(add, root, file, knowledgeAreaRoot, format) {
  const rel = toPosix(path.relative(root, file));
  const text = readText(file);
  const fm = parseFrontMatter(text);
  if (fm.error) add('FRONT_MATTER_BAD', rel, 1, fm.error);
  else if (!fm.data) add('FRONT_MATTER_MISSING', rel, 1, `a page starts with front matter holding ${PAGE_FIELDS.join(', ')}`);
  else {
    for (const field of PAGE_FIELDS) {
      const v = fm.data[field];
      if (v === undefined || v === '' || (Array.isArray(v) && !v.length)) {
        add('FRONT_MATTER_FIELD', rel, 1, `front matter has no ${field}`);
      } else if (typeof v === 'string' && /<[^<>\n]+>/.test(v)) {
        add('PLACEHOLDER_LEFT', rel, 1, `template field in ${field} was not filled in`);
      } else if (field === 'summary' && String(v).includes('\n')) {
        add('FRONT_MATTER_FIELD', rel, 1, 'summary is one line');
      }
    }
    checkTimestamp(add, rel, 1, 'updated', fm.data.updated, format);
  }
  const lines = proseLines(fm.body);
  checkFootnotes(add, rel, fm.body, fm.bodyStartLine, knowledgeAreaRoot);
  checkPlaceholders(add, rel, lines, fm.bodyStartLine);
  checkLinks(add, rel, file, lines, fm.bodyStartLine);
}

// Sources keep their own text, so only the fields add wrote are checked.
function checkSources(add, root, sourcesDir, format) {
  const files = walk(sourcesDir).filter(isSource);
  for (const file of files.filter(isMarkdown)) {
    const rel = toPosix(path.relative(root, file));
    const fm = parseFrontMatter(readText(file));
    if (fm.error) add('FRONT_MATTER_BAD', rel, 1, fm.error);
    else if (!fm.data || fm.data.added === undefined) add('FRONT_MATTER_FIELD', rel, 1, 'a Markdown source needs added in its front matter');
    else checkTimestamp(add, rel, 1, 'added', fm.data.added, format);
  }
  const rows = readAdded(sourcesDir);
  const addedRel = toPosix(path.relative(root, path.join(sourcesDir, ADDED_FILE)));
  const byName = new Map(rows.map((r) => [r.file, r]));
  for (const file of files.filter((f) => !isMarkdown(f))) {
    const name = toPosix(path.relative(sourcesDir, file));
    if (!byName.has(name)) add('ADDED_ROW_MISSING', addedRel, 1, `${name} has no row`);
  }
  for (const r of rows) {
    if (!fs.existsSync(path.join(sourcesDir, r.file))) add('ADDED_ROW_STALE', addedRel, 1, `row for ${r.file}, which does not exist`);
    checkTimestamp(add, addedRel, 1, `added for ${r.file}`, r.added, format);
  }
}

// ---------- A knowledge area's decisions.md ----------

export const DECISIONS_FILE = 'decisions.md';

const isDecisionRow = (line) => /^\| \d{4}-\d{2}-\d{2} \|/.test(line);

// A decision row states today's rule, not the talk that led to it. Quoted text and code are left out, so a row may name the words.
const SAID_PAST = /\b(said|replied|confirmed|told|agreed)\b/i;
export function diaryReasons(row) {
  const plain = row.replace(/`[^`]*`/g, '').replace(/"[^"]*"/g, '');
  const out = [];
  const said = SAID_PAST.exec(plain);
  if (said) out.push({ code: 'DIARY_SAID', message: `reports a conversation ("${said[1]}"): write the decision as it stands today` });
  const dates = plain.match(/\b\d{4}-\d{2}-\d{2}\b/g) ?? [];
  if (dates.length >= 2) out.push({ code: 'DIARY_DATES', message: `holds ${dates.length} dates: keep the row's own date, and replace an older decision instead of adding to it` });
  return out;
}

// The anchor a heading gets: "Adding sources" -> "adding-sources".
export const anchorOf = (heading) => heading.trim().toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-');

// Agents read the Topics line, then only their topic, so the line must name every "## " heading and no other.
// Rows run newest first within each topic table. A row count at the limit is a warning: only a person can judge what to cut.
//   DECISIONS_TOPICS  the Topics line and the headings disagree (refused)
//   DECISIONS_ORDER   a row dated later than the row above it (refused)
//   DIARY_SAID        a row reports a conversation ("said", "confirmed" ...) outside quotes and code (refused)
//   DIARY_DATES       a row holds two or more dates, its date column included (refused)
//   DECISIONS_ROWS    the row count reached decisions.rowLimit in wiki.config.json (warning)
//   DECISIONS_TRIM    decisions.trimAfter rows were added since the last trim (warning)
export function checkDecisions(add, rel, text, rowLimit, trim = null) {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const headings = [];
  lines.forEach((l, i) => { if (/^## /.test(l)) headings.push({ name: l.slice(3).trim(), line: i + 1 }); });
  const at = lines.findIndex((l) => /^Topics:/.test(l));
  if (at < 0) {
    add('DECISIONS_TOPICS', rel, 1, 'no "Topics:" line: add one under the lead-in that links each ## heading');
  } else {
    const listed = [...lines[at].matchAll(/\[([^\]]+)\]\(#([^)]*)\)/g)].map(([, name, anchor]) => ({ name, anchor }));
    for (const h of headings) {
      if (!listed.some((t) => t.name === h.name)) add('DECISIONS_TOPICS', rel, h.line, `topic "${h.name}" is missing from the Topics line: add [${h.name}](#${anchorOf(h.name)})`);
    }
    for (const t of listed) {
      if (!headings.some((h) => h.name === t.name)) add('DECISIONS_TOPICS', rel, at + 1, `the Topics line names "${t.name}", which has no ## heading`);
      else if (t.anchor !== anchorOf(t.name)) add('DECISIONS_TOPICS', rel, at + 1, `the link for "${t.name}" must be #${anchorOf(t.name)}`);
    }
  }
  let above = null;
  lines.forEach((line, i) => {
    if (!isDecisionRow(line)) { above = null; return; }
    const date = line.slice(2, 12);
    if (above && date > above) add('DECISIONS_ORDER', rel, i + 1, `dated ${date}, later than the row above it (${above}): rows run newest first, so move it to the top of its table`);
    above = date;
    for (const r of diaryReasons(line)) add(r.code, rel, i + 1, r.message);
  });
  const rows = lines.filter(isDecisionRow).length;
  if (rows >= rowLimit) {
    add('DECISIONS_ROWS', rel, 1, `${rows} rows, at or past the limit of ${rowLimit} in wiki.config.json: tell the user, who may trim it or ask for evolve`, true);
  }
  if (trim && trim.added >= trim.trimAfter) {
    add('DECISIONS_TRIM', rel, 1, `${trim.added} rows added since ${trim.since}, at or past decisions.trimAfter (${trim.trimAfter}) in wiki.config.json: tell the user, who reviews the rows together and commits the trim with a subject starting "${TRIM_SUBJECT}"`, true);
  }
}

// The last trim of a decisions.md is the latest commit touching it whose subject starts "decisions trim:".
// With none, the count starts at the commit that added the file. Nothing is stored, so the count cannot go stale.
export const TRIM_SUBJECT = 'decisions trim:';

function gitOut(root, args) {
  const r = spawnSync('git', args, { cwd: root, encoding: 'utf8' });
  return r.status === 0 ? r.stdout : null;
}

// { added, since } for one decisions.md: rows in the working file that the base commit did not have. null outside git.
export function trimCount(root, rel, text) {
  if (gitOut(root, ['rev-parse', '--git-dir']) === null) return null;
  const lastLine = (out) => (out ?? '').trim().split('\n').filter(Boolean).at(-1) ?? null;
  const base = (gitOut(root, ['log', '-1', '--format=%H', `--grep=^${TRIM_SUBJECT}`, '--', rel]) ?? '').trim()
    || lastLine(gitOut(root, ['log', '--diff-filter=A', '--format=%H', '--', rel]));
  const before = base ? gitOut(root, ['show', `${base}:${rel}`]) ?? '' : '';
  const had = new Set(before.replace(/\r\n/g, '\n').split('\n').filter(isDecisionRow));
  const added = text.replace(/\r\n/g, '\n').split('\n').filter((l) => isDecisionRow(l) && !had.has(l)).length;
  const since = base ? (gitOut(root, ['log', '-1', '--format=%ad', '--date=short', base]) ?? '').trim() : 'the start';
  return { added, since };
}

// ---------- Rule IDs ----------

// A rule with no check ends with its ID, such as {#ONE_QUESTION}. A rule with a check is named by the code its check prints.
//   RULE_ID_BAD   an ID that is not upper case letters, digits and _ (refused)
//   RULE_ID_DUP   an ID used by two rules in AGENTS.md and rules/*.md (refused)
export const ID_FORM = /^[A-Z][A-Z0-9_]*$/;

export function checkRuleIds(root = DEFAULT_ROOT) {
  const files = ['AGENTS.md'];
  const rules = path.join(root, 'rules');
  if (fs.existsSync(rules)) files.push(...fs.readdirSync(rules).filter((f) => f.endsWith('.md')).sort().map((f) => `rules/${f}`));
  const findings = [];
  const seen = new Map();
  for (const file of files.filter((f) => fs.existsSync(path.join(root, f)))) {
    readText(path.join(root, file)).split('\n').forEach((text, i) => {
      for (const [, id] of text.replace(/`[^`]*`/g, "").matchAll(/\{#([^}]*)\}/g)) {
        const at = `${file}:${i + 1}`;
        if (!ID_FORM.test(id)) findings.push({ code: 'RULE_ID_BAD', file, line: i + 1, message: `"${id}" is not an ID: use upper case letters, digits and _` });
        else if (seen.has(id)) findings.push({ code: 'RULE_ID_DUP', file, line: i + 1, message: `${id} is already the ID of ${seen.get(id)}: give this rule its own ID` });
        else seen.set(id, at);
      }
    });
  }
  return findings;
}

// ---------- The AGENTS.md map ----------

export const MAP_FILE = 'AGENTS.md';

// Every path in backticks in AGENTS.md must exist. A path is backticked text with a "/" and no spaces.
// `<knowledge-area>` stands for each knowledge area in turn. A private `.local.` file is skipped: it exists only on its owner's machine.
export function checkMap(root = DEFAULT_ROOT) {
  const file = path.join(root, MAP_FILE);
  if (!fs.existsSync(file)) return [];
  const knowledgeAreas = knowledgeAreasOf(root);
  const out = [];
  readText(file).split('\n').forEach((line, i) => {
    for (const [, p] of line.matchAll(/`([^`\s]+)`/g)) {
      if (!p.includes('/') || p.startsWith('-') || p.includes('.local.')) continue;
      const targets = p.includes('<knowledge-area>') ? knowledgeAreas.map((s) => p.replaceAll('<knowledge-area>', s)) : [p];
      for (const t of targets) {
        if (!fs.existsSync(path.join(root, t))) {
          out.push({ code: 'MAP_STALE', file: MAP_FILE, line: i + 1, message: `${t} does not exist: fix the path in ${MAP_FILE}` });
        }
      }
    }
  });
  return out;
}

// Runs every check and returns the findings, sorted by file and line.
// held/ is git-ignored, so only this check sees it grow. A warning, never a block.
function checkHeld(add, root, heldDir, heldWarnAt) {
  if (!fs.existsSync(heldDir)) return;
  const held = walk(heldDir).filter((f) => path.basename(f) !== 'HELD.md' && path.basename(f) !== '.gitkeep');
  if (held.length < heldWarnAt) return;
  const rel = toPosix(path.relative(root, path.join(heldDir, 'HELD.md')));
  add('HELD_GROWING', rel, 1, `${held.length} sources are held, the limit is sources.heldWarnAt (${heldWarnAt}). Go through HELD.md: fix and add each one again, or delete its copy and its line. Ask for help if you are unsure.`, true);
}

export function checkWiki({ root = DEFAULT_ROOT, knowledgeArea } = {}) {
  const { timestamps: { format }, decisions: { rowLimit, trimAfter }, sources: { heldWarnAt } } = loadConfig(root);
  const findings = knowledgeArea ? [] : [...checkMap(root), ...checkRuleIds(root)];
  const add = (code, file, line, message, warn = false) => findings.push({ code, file, line, message, ...(warn && { warn }) });
  for (const name of knowledgeAreasOf(root, knowledgeArea)) {
    const knowledgeAreaRoot = path.join(root, 'knowledge-areas', name);
    const pages = walk(path.join(knowledgeAreaRoot, 'pages')).filter(isMarkdown);
    for (const file of pages) checkPage(add, root, file, knowledgeAreaRoot, format);
    for (const file of ['index.md', 'log.md'].map((f) => path.join(knowledgeAreaRoot, f)).filter((f) => fs.existsSync(f))) {
      const rel = toPosix(path.relative(root, file));
      checkLinks(add, rel, file, proseLines(readText(file)), 1);
    }
    checkSources(add, root, path.join(knowledgeAreaRoot, 'sources'), format);
    checkHeld(add, root, path.join(knowledgeAreaRoot, 'held'), heldWarnAt);
    const decisions = path.join(knowledgeAreaRoot, DECISIONS_FILE);
    if (fs.existsSync(decisions)) {
      const rel = toPosix(path.relative(root, decisions));
      const text = readText(decisions);
      const count = trimCount(root, rel, text);
      checkDecisions(add, rel, text, rowLimit, count && { ...count, trimAfter });
    }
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
  logViolations(DEFAULT_ROOT, findings, 'check');
  for (const f of findings) console.log(`${f.warn ? 'warning ' : ''}${f.code}  ${f.file}:${f.line}  ${f.message}`);
  const problems = findings.filter((f) => !f.warn).length;
  console.log(problems ? 'check: problems found' : findings.length ? 'check: clean, with warnings' : 'check: clean');
  process.exit(problems ? 1 : 0);
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) main();

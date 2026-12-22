#!/usr/bin/env node
// Story check: each story in learnings/ agrees with the rules in the AGENTS.md files and with the index.
//   node scripts/story-check.mjs [--root <workspace>]    Prints one line per problem. Exit 1 when there is any.
// The guard runs it when a staged file is a story or an AGENTS.md file.
// It checks structure and links. It cannot judge whether a story's summary says what its rule says: an agent reads the two side by side.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_ROOT } from './lib.mjs';

export const STORY_DIR = 'learnings';
export const RULE_FILES = ['AGENTS.md', 'working-styles/default/AGENTS.md', 'learnings/README.md'];
const INDEX = 'learnings/README.md'; // holds a rule too (Writing a story), and an index row for every story
const KEYS = ['title', 'topic', 'stage', 'tags', 'rule', 'summary'];
const TOPICS = ['Direction', 'Learnings', 'Checks'];
const STAGES = ['watching', 'watchout', 'decided'];

const read = (root, f) => { try { return fs.readFileSync(path.join(root, f), 'utf8'); } catch { return null; } };

// The `key: value` lines of a story's front matter, or null when it has none.
export function frontMatter(text) {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  if (lines[0].trim() !== '---') return null;
  const end = lines.indexOf('---', 1);
  if (end === -1) return null;
  const data = {};
  for (const l of lines.slice(1, end)) {
    const m = l.match(/^([A-Za-z_][\w-]*):\s*(.*)$/);
    if (m) data[m[1]] = m[2].trim();
  }
  return data;
}

// Every rule name the repo defines: a {#TAG} in a rule file, or a code a script prints.
export function ruleNames(root) {
  const tags = new Set();
  for (const f of RULE_FILES) for (const m of (read(root, f) ?? '').matchAll(/\{#([A-Z][A-Z0-9_]*)\}/g)) tags.add(m[1]);
  const codes = new Set();
  const dir = path.join(root, 'scripts');
  for (const f of fs.existsSync(dir) ? fs.readdirSync(dir).filter((n) => n.endsWith('.mjs')) : []) {
    const text = read(root, `scripts/${f}`);
    for (const m of text.matchAll(/code: '([A-Z][A-Z0-9_]*)'|ERROR ([A-Z][A-Z0-9_]*)\b/g)) codes.add(m[1] ?? m[2]);
  }
  return { tags, codes };
}

// The rule-file lines that link to a story, with the file and line number.
function linkLines(root, story) {
  const out = [];
  for (const f of RULE_FILES) {
    (read(root, f) ?? '').split('\n').forEach((text, i) => {
      // In the index file only a line that carries a {#TAG} is a rule. Other lines are index rows.
      const links = f === INDEX ? text.includes(`](${story})`) && /\{#[A-Z]/.test(text) : text.includes(`${STORY_DIR}/${story}`);
      if (links) out.push({ file: f, line: i + 1, text });
    });
  }
  return out;
}

export function storyCheck(root = DEFAULT_ROOT) {
  const errors = [];
  const err = (code, file, line, msg) => errors.push({ code, file, line, msg });
  const dir = path.join(root, STORY_DIR);
  if (!fs.existsSync(dir)) return errors;
  const stories = fs.readdirSync(dir).filter((n) => n.endsWith('.md') && n !== 'README.md').sort();
  const index = read(root, `${STORY_DIR}/README.md`) ?? '';
  const decisions = read(root, 'workshop/decisions.md') ?? '';
  const { tags, codes } = ruleNames(root);

  for (const name of stories) {
    const file = `${STORY_DIR}/${name}`;
    const fm = frontMatter(read(root, file));
    if (!fm) { err('STORY_FRONT_MATTER', file, 1, 'has no front matter.'); continue; }
    for (const k of KEYS) if (!fm[k]) err('STORY_FRONT_MATTER', file, 1, `front matter has no "${k}".`);
    if (fm.topic && !TOPICS.includes(fm.topic)) err('STORY_VALUE', file, 1, `topic "${fm.topic}" is not one of ${TOPICS.join(', ')}.`);
    if (fm.stage && !STAGES.includes(fm.stage)) err('STORY_VALUE', file, 1, `stage "${fm.stage}" is not one of ${STAGES.join(', ')}.`);
    if (!index.includes(`(${name})`)) err('STORY_NOT_INDEXED', file, 1, `is not in the index in ${STORY_DIR}/README.md.`);
    if (!fm.rule) continue;
    if (fm.stage && fm.stage !== 'decided' && fm.rule !== 'none') err('STORY_RULE_STAGE', file, 1, `stage is ${fm.stage}, so rule must be none.`);
    if (fm.rule === 'none') {
      if (fm.stage === 'decided' && !decisions.includes(`${STORY_DIR}/${name}`)) err('STORY_RULE_STAGE', file, 1, 'is decided with rule none, and no row in workshop/decisions.md links it.');
      continue;
    }
    if (!tags.has(fm.rule) && !codes.has(fm.rule)) err('STORY_RULE_UNKNOWN', file, 1, `rule ${fm.rule} is not a {#TAG} in a rule file or a code a script prints.`);
    const links = linkLines(root, name);
    if (!links.length) err('STORY_NOT_LINKED', file, 1, `no rule in ${RULE_FILES.join(' or ')} links to it.`);
    else if (tags.has(fm.rule) && !links.some((l) => l.text.includes(`{#${fm.rule}}`))) {
      err('STORY_RULE_MISMATCH', file, 1, `rule ${fm.rule} is not on the line that links it (${links[0].file}:${links[0].line}).`);
    }
  }

  // A rule that links a story that does not exist.
  for (const f of RULE_FILES) {
    (read(root, f) ?? '').split('\n').forEach((text, i) => {
      if (f === INDEX) return;
      for (const m of text.matchAll(/learnings\/([\w-]+\.md)/g)) {
        if (!fs.existsSync(path.join(dir, m[1]))) err('RULE_STORY_MISSING', f, i + 1, `links ${STORY_DIR}/${m[1]}, which does not exist.`);
      }
    });
  }
  return errors;
}

export function main(argv) {
  let root = DEFAULT_ROOT;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--root') root = argv[++i];
    else { console.error('Usage: story-check.mjs [--root <workspace>]'); return 2; }
  }
  const errors = storyCheck(path.resolve(root));
  for (const e of errors) console.error(`ERROR ${e.code} ${e.file}:${e.line}  ${e.msg}`);
  return errors.length ? 1 : 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main(process.argv.slice(2));
}

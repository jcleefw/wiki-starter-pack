#!/usr/bin/env node
// Adds a knowledge area: the folder, its knowledge-area.json and a decisions.md with an empty Topics line.
// The generator uses the same writer for a new wiki's first knowledge area.
//   node scripts/knowledge-area.mjs new <name> [--owner <name>]
//
// It writes the files and commits nothing. index.md, log.md and ingested.json come with the first ingest.
// Adding one by hand works too: the guard and check.mjs name any missing piece.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_ROOT, KNOWLEDGE_AREA_NAME, toPosix, fail } from './lib.mjs';
import { KEEP_FILE } from './add.mjs';

// The page folders a knowledge area starts with. Each holds a .gitkeep, so git keeps it
// and the AGENTS.md map check finds it on a fresh clone.
export const PAGE_FOLDERS = ['subjects', 'concepts', 'how-to', 'answers'];

export const DECISIONS = `# Decisions

Rules this knowledge area adds to the pack's defaults. Each topic is a \`## \` heading over a \`| Date | Decision |\` table, newest first. Read the Topics line, then only the topic you work in. A new row goes at the top of its topic's table. When no topic fits, suggest a new topic to the user, then add its heading and list it on the Topics line.

Topics:
`;

// Writes the knowledge area's folder and returns the files written, relative to the root.
export function writeKnowledgeArea(root, name, owner = '') {
  if (!KNOWLEDGE_AREA_NAME.test(name || '')) fail(`knowledge area name "${name ?? ''}" must be lower case letters, digits and dashes`);
  const dir = path.join(root, 'knowledge-areas', name);
  if (fs.existsSync(dir)) fail(`knowledge-areas/${name}/ already exists`);
  const files = {
    'knowledge-area.json': `${JSON.stringify({ name, parent: null, owner }, null, 2)}\n`,
    'decisions.md': DECISIONS,
  };
  for (const sub of ['sources', ...PAGE_FOLDERS.map((p) => `pages/${p}`)]) files[`${sub}/${KEEP_FILE}`] = '';
  for (const [rel, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
    fs.writeFileSync(path.join(dir, rel), text);
  }
  return Object.keys(files).map((rel) => toPosix(path.join('knowledge-areas', name, rel)));
}

function main() {
  const argv = process.argv.slice(2);
  const usage = 'usage: node scripts/knowledge-area.mjs new <name> [--owner <name>]';
  const [cmd, name, ...rest] = argv;
  let owner = '';
  try {
    if (cmd !== 'new' || !name || name.startsWith('--')) fail(usage);
    for (let i = 0; i < rest.length; i++) {
      if (rest[i] === '--owner') owner = rest[++i] ?? '';
      else fail(`unknown argument ${rest[i]}\n${usage}`);
    }
    const files = writeKnowledgeArea(DEFAULT_ROOT, name, owner);
    console.log(`Knowledge area "${name}" added. Stage these files on a branch and commit them:`);
    for (const f of files) console.log(`  ${f}`);
  } catch (e) {
    if (!e.userFacing) throw e;
    console.error(`knowledge-area: ${e.message}`);
    process.exitCode = 1;
  }
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) main();

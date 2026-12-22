#!/usr/bin/env node
// Adds a knowledge area: its folder, knowledge-area.json and a decisions.md with an empty Topics line.
// The generator uses the same writer for a new wiki's first knowledge area.
//   node scripts/knowledge-area.mjs new <name> [--owner <name>]
// It writes files and commits nothing. Stage the files it lists, on a branch.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_ROOT, KNOWLEDGE_AREA_NAME, toPosix, fail } from './lib.mjs';

export const DECISIONS = `# Decisions

Rules this knowledge area adds to the pack's defaults. Each topic is a \`## \` heading over a \`| Date | Decision |\` table, newest first. Read the Topics line, then only the topic you work in. A new row goes at the top of its topic's table. When no topic fits, suggest a new topic to the user, then add its heading and list it on the Topics line.

Topics:
`;

// A first knowledge area carries this example, so a user sees a filled topic. A team deletes it.
export const DECISIONS_EXAMPLE = `Topics: Example topic

## Example topic

| Date | Decision |
|---|---|
| YYYY-MM-DD | Example row: write the decision and its reason as one or two short sentences. Delete this topic and this row, then list your own topics on the Topics line. |
`;
// Writes the knowledge area's files and returns them, relative to the wiki root.
// With example, its decisions.md holds an example topic and row.
export function writeKnowledgeArea(root, name, owner = '', { example = false } = {}) {
  if (!KNOWLEDGE_AREA_NAME.test(name || '')) fail(`knowledge area name "${name ?? ''}" must be lower case letters, digits and dashes`);
  const dir = path.join(root, 'knowledge-areas', name);
  if (fs.existsSync(dir)) fail(`knowledge-areas/${name}/ already exists`);
  const files = {
    'knowledge-area.json': `${JSON.stringify({ name, parent: null, owner }, null, 2)}\n`,
    'decisions.md': example ? DECISIONS.replace(/Topics:\n$/, DECISIONS_EXAMPLE) : DECISIONS,
  };
  fs.mkdirSync(dir, { recursive: true });
  for (const [rel, text] of Object.entries(files)) fs.writeFileSync(path.join(dir, rel), text);
  return Object.keys(files).map((rel) => toPosix(path.join('knowledge-areas', name, rel)));
}

function main() {
  const usage = 'usage: node scripts/knowledge-area.mjs new <name> [--owner <name>]';
  const [cmd, name, ...rest] = process.argv.slice(2);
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

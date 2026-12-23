#!/usr/bin/env node
// Starts a new wiki repo from pack/.
//   node scripts/start-new-wiki.mjs <folder> --knowledge-area <name> [--owner <name>]
//
// It copies only the files git tracks in pack/, so no local or private file comes along.
// Symlinks stay links. It then adds the first knowledge area, makes the first commit on main
// and turns on the commit guard. The guard refuses commits on main, so the first commit comes first.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { KNOWLEDGE_AREA_NAME } from '../pack/scripts/lib.mjs';
import { writeKnowledgeArea } from '../pack/scripts/knowledge-area.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const PACK = path.join(REPO, 'pack');

class UserError extends Error {}

function run(cwd, cmd, args) {
  const r = spawnSync(cmd, args, { cwd, encoding: 'utf8' });
  if (r.status !== 0) throw new UserError(`${cmd} ${args.join(' ')}: ${(r.stderr || r.stdout).trim()}`);
  return r.stdout;
}

const isLink = (file) => {
  try { return fs.lstatSync(file).isSymbolicLink(); } catch { return false; }
};

// The files git tracks under pack/, as paths inside pack/.
function trackedFiles() {
  return run(REPO, 'git', ['ls-files', '-z', '--', 'pack']).split('\0').filter(Boolean).map((f) => f.slice('pack/'.length));
}

function copyPack(target) {
  for (const rel of trackedFiles()) {
    const from = path.join(PACK, rel);
    const to = path.join(target, rel);
    if (!fs.existsSync(from) && !isLink(from)) continue; // deleted in the working tree
    fs.mkdirSync(path.dirname(to), { recursive: true });
    if (isLink(from)) fs.symlinkSync(fs.readlinkSync(from), to);
    else {
      fs.copyFileSync(from, to);
      fs.chmodSync(to, fs.statSync(from).mode);
    }
  }
}

export function startNewWiki({ target, knowledgeArea, owner = '' }) {
  if (!target) throw new UserError('name the folder for the new wiki');
  if (!KNOWLEDGE_AREA_NAME.test(knowledgeArea || '')) {
    throw new UserError(`--knowledge-area "${knowledgeArea ?? ''}" must be lower case letters, digits and dashes`);
  }
  const root = path.resolve(target);
  if (root === REPO || root.startsWith(REPO + path.sep)) throw new UserError('the new wiki must be outside the starter-pack repo');
  if (fs.existsSync(root) && fs.readdirSync(root).length) throw new UserError(`${root} exists and is not empty`);

  fs.mkdirSync(root, { recursive: true });
  copyPack(root);
  writeKnowledgeArea(root, knowledgeArea, owner, { example: true });
  run(root, 'git', ['init', '-q', '-b', 'main']);
  run(root, 'git', ['add', '--all']);
  run(root, 'git', ['commit', '-q', '-m', 'Start the wiki from the starter pack']);
  run(root, process.execPath, ['scripts/guard.mjs', 'install']);
  return root;
}

function main() {
  const argv = process.argv.slice(2);
  const opts = {};
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--knowledge-area') opts.knowledgeArea = argv[++i];
    else if (argv[i] === '--owner') opts.owner = argv[++i];
    else if (!argv[i].startsWith('--') && !opts.target) opts.target = argv[i];
    else { opts.bad = argv[i]; break; }
  }
  try {
    if (opts.bad) throw new UserError(`unknown argument ${opts.bad}`);
    const root = startNewWiki(opts);
    console.log(`New wiki in ${root}, with knowledge area "${opts.knowledgeArea}".`);
    console.log('The commit guard is on. It refuses commits on main, so create a branch before your first change:');
    console.log('  git switch -c setup');
  } catch (e) {
    if (!(e instanceof UserError) && !e.userFacing) throw e;
    console.error(`start-new-wiki: ${e.message}`);
    console.error('usage: node scripts/start-new-wiki.mjs <folder> --knowledge-area <name> [--owner <name>]');
    process.exitCode = 1;
  }
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) main();

// Shared helpers for the working-style scripts. No dependencies: Node built-ins only.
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

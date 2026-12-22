// Shared helpers for the working-style scripts. No dependencies: Node built-ins only.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
export const DEFAULT_ROOT = path.resolve(SCRIPT_DIR, '..', '..'); // workshop/scripts -> repo root

export function readText(file) {
  return fs.readFileSync(file, 'utf8');
}

// The people file: who is who, so a name can become a role. Turned on by the PEOPLE_FILE option.
//
// One table, one row per person:
//   | Name | Also known as | Organization | Role |
//   | Jane Doe | Jane, JD | Example Co | support lead |
// "Also known as" lists other ways sources write the name, comma-separated. Name and Role are required.
//
// Where it lives depends on who reads the wiki:
//   WIKI_PRIVATE   people.md, committed and shared with the team.
//   WIKI_PUBLIC    .agents/people.local.md, which git ignores, so no name reaches the wiki.
// The commit guard runs peopleProblems: it refuses people.md tracked in a public wiki (PEOPLE_PUBLIC).
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { DEFAULT_ROOT, fail } from './lib.mjs';
import { readConfig, optionsOn } from './rules.mjs';

export const PEOPLE_SHARED = 'people.md';
export const PEOPLE_LOCAL = '.agents/people.local.md';
const HEADER = /^\|\s*Name\s*\|\s*Also known as\s*\|\s*Organization\s*\|\s*Role\s*\|\s*$/;

// The path of this wiki's people file, relative to the root.
export const peoplePath = (on) => (on.has('WIKI_PUBLIC') ? PEOPLE_LOCAL : PEOPLE_SHARED);

// Reads the table: { name, aliases, organization, role } each. Refuses a file with no table or a row with no name or role.
export function parsePeople(text, file = PEOPLE_SHARED) {
  const lines = text.split('\n');
  const start = lines.findIndex((l) => HEADER.test(l));
  if (start < 0) fail(`${file} needs a table with the columns | Name | Also known as | Organization | Role |`);
  const people = [];
  for (let i = start + 2; i < lines.length && lines[i].startsWith('|'); i++) {
    const cells = lines[i].split('|').slice(1, -1).map((c) => c.trim());
    const [name, aka = '', organization = '', role = ''] = cells;
    if (!name || !role) fail(`${file} line ${i + 1}: every row needs a Name and a Role`);
    people.push({ name, aliases: aka.split(',').map((a) => a.trim()).filter(Boolean), organization, role });
  }
  return people;
}

// This wiki's people file, when PEOPLE_FILE is on: { path, text, people }. Null when the option is off.
// Refuses when the option is on and the file is missing.
export function readPeople(root = DEFAULT_ROOT) {
  const on = optionsOn(readConfig(root));
  if (!on.has('PEOPLE_FILE')) return null;
  const rel = peoplePath(on);
  const file = path.join(root, rel);
  if (!fs.existsSync(file)) fail(`PEOPLE_FILE is on, but ${rel} is missing: a builder writes it, with the columns | Name | Also known as | Organization | Role |`);
  const text = fs.readFileSync(file, 'utf8');
  return { path: rel, text, people: parsePeople(text, rel) };
}

// For the commit guard: a public wiki never tracks people.md, since it holds every name.
export function peopleProblems(root = DEFAULT_ROOT) {
  const on = optionsOn(readConfig(root));
  if (!on.has('WIKI_PUBLIC')) return [];
  const r = spawnSync('git', ['ls-files', '--', PEOPLE_SHARED], { cwd: root, encoding: 'utf8' });
  if (r.status !== 0 || !r.stdout.trim()) return [];
  return [`${PEOPLE_SHARED} is tracked, but anyone may read this wiki (WIKI_PUBLIC): run git rm --cached ${PEOPLE_SHARED}, and keep the file as ${PEOPLE_LOCAL}`];
}

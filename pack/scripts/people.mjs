// The people file: who is who. Turned on by the PEOPLE_FILE option.
//
// One table, one row per person:
//   | Name | Also known as | Organization | Role |
//   | Jane Doe | Jane, JD | Example Co | support lead |
// "Also known as" lists other ways sources write the name, comma-separated. Name and Role are required.
//
// It is people.md at the wiki root, committed and shared with the team. Names stay in every wiki,
// so the file reveals nothing the sources do not. add start prints it for the wiki-redaction-agent.
import fs from 'node:fs';
import path from 'node:path';
import { DEFAULT_ROOT, fail } from './lib.mjs';
import { readConfig, optionsOn } from './rules.mjs';

export const PEOPLE_FILE = 'people.md';
const HEADER = /^\|\s*Name\s*\|\s*Also known as\s*\|\s*Organization\s*\|\s*Role\s*\|\s*$/;

// Reads the table: { name, aliases, organization, role } each. Refuses a file with no table or a row with no name or role.
export function parsePeople(text, file = PEOPLE_FILE) {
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
  if (!optionsOn(readConfig(root)).has('PEOPLE_FILE')) return null;
  const file = path.join(root, PEOPLE_FILE);
  if (!fs.existsSync(file)) fail(`PEOPLE_FILE is on, but ${PEOPLE_FILE} is missing: a builder writes it, with the columns | Name | Also known as | Organization | Role |`);
  const text = fs.readFileSync(file, 'utf8');
  return { path: PEOPLE_FILE, text, people: parsePeople(text) };
}

// For the commit guard (PEOPLE_CONTACT): people.md is committed without redaction, so it must hold no
// contact. Nothing in it needs an @ or a long number, so the check is wider than pass 1: any email,
// and any run of 5 or more digits, such as a phone or an ID, with a single space, dash, dot or bracket between them. Names the line,
// never the value. A wiki with no people.md has nothing to check.
const EMAIL_IN = /[^\s@|]+@[^\s@|]+\.[A-Za-z]{2,}/;
const LONG_NUMBER = /\d(?:[\s.()-]?\d){4,}/;
export function peopleContactProblems(root = DEFAULT_ROOT) {
  const file = path.join(root, PEOPLE_FILE);
  if (!fs.existsSync(file)) return [];
  const problems = [];
  fs.readFileSync(file, 'utf8').split('\n').forEach((line, i) => {
    if (EMAIL_IN.test(line)) problems.push(`${PEOPLE_FILE} line ${i + 1} holds an email: remove it, the file lists names and roles only`);
    else if (LONG_NUMBER.test(line)) problems.push(`${PEOPLE_FILE} line ${i + 1} holds a long number, such as a phone or an ID: remove it, the file lists names and roles only`);
  });
  return problems;
}

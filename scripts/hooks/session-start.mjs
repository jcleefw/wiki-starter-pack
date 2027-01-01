#!/usr/bin/env node
// SessionStart: at the start of a session and after a compaction, puts workshop/status.md and the Topics line of
// workshop/decisions.md into the session. Reason: the rule SESSION_START_READ alone was often skipped after a compaction.
// Text over MAX_CHARS may be cut by the harness, so a longer status file is named for the agent to read instead.
// A failure here prints nothing and never blocks the session.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_ROOT } from '../lib.mjs';

export const MAX_CHARS = 9000;
const STATUS = 'workshop/status.md';
const DECISIONS = 'workshop/decisions.md';

const read = (root, file) => { try { return fs.readFileSync(path.join(root, file), 'utf8').trim(); } catch { return ''; } };

// The text for the session, or '' when neither file has anything to load.
export function records(root) {
  const status = read(root, STATUS);
  const topics = read(root, DECISIONS).split('\n').find((l) => l.startsWith('Topics:')) ?? '';
  const parts = [];
  if (topics) parts.push(`${DECISIONS}, ${topics}\nRead a topic's table before work in that topic.`);
  if (status) parts.push(`${STATUS}:\n\n${status}`);
  if (!parts.length) return '';
  const text = ['Loaded by the session-start hook. When a compaction summary and these files differ, follow the files.', ...parts].join('\n\n');
  if (text.length <= MAX_CHARS) return text;
  return [`${STATUS} is too long to load here. Read it in full before you answer.`, topics && parts[0]].filter(Boolean).join('\n\n');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const text = records(DEFAULT_ROOT);
    if (text) console.log(text);
  } catch { /* never block the session */ }
}

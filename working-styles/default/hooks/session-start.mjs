#!/usr/bin/env node
// SessionStart hook. Puts workshop/status.md and the Topics line of workshop/decisions.md into the session,
// so the agent knows the open work and the decisions without the user asking. Never blocks: always exit 0.
// AGENTS.md ("Start a session by reading...") says the same, and this hook does it.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { KEYS, missingKeys, readProfile } from '../scripts/profile.mjs';

const root = process.env.CLAUDE_PROJECT_DIR || process.cwd();
const read = (f) => { try { return readFileSync(join(root, f), 'utf8'); } catch { return null; } };

const parts = [];
const status = read('workshop/status.md');
if (status) parts.push(`## workshop/status.md\n\n${status}`);
const topics = (read('workshop/decisions.md') || '').split('\n').find((l) => l.startsWith('Topics:'));
if (topics) parts.push(`## workshop/decisions.md, Topics line\n\n${topics}\nRead a topic's table before work in that topic.`);

// The standing rules, copied from AGENTS.md at run time (never a second copy to edit). A long session fades them, and this hook
// runs again after a compaction, so they come back fresh. AGENTS.md stays the one source.
const agents = (read('AGENTS.md') || '').split('\n');
const judgement = (() => {
  const i = agents.indexOf('## Judgement');
  if (i < 0) return null;
  let j = i + 1;
  while (j < agents.length && !agents[j].startsWith('## ')) j++;
  return agents.slice(i + 1, j).join('\n').trim();
})();
const loop = (() => {
  const i = agents.findIndex((l) => l.startsWith('- **Correction loop'));
  if (i < 0) return null;
  let j = i + 1;
  while (j < agents.length && !agents[j].startsWith('- ') && !agents[j].startsWith('## ')) j++;
  return agents.slice(i, j).join('\n').trim();
})();
if (judgement || loop) {
  parts.push(`## Standing rules, copied from AGENTS.md\n\nThese fade in a long session. Follow them now.\n\n${[loop && `### Correction loop\n\n${loop}`, judgement && `### Judgement\n\n${judgement}`].filter(Boolean).join('\n\n')}`);
}

// Project overrides: this project's own rules, applied over the defaults. AGENTS.md tells every harness to read the file,
// and this hook injects it for Claude Code. A later rule wins.
const overrides = read('project/overrides.md');
if (overrides && !/^- None yet\.$/m.test(overrides)) parts.push(`## project/overrides.md (wins over the defaults)\n\n${overrides.trim()}`);

// How to ask the user to decide. The template is read at run time, so editing it changes the next session.
const askTemplate = read('working-styles/default/templates/decision-question.md');
if (askTemplate) parts.push(askTemplate.trim());

// The user's private profile (.agents/profile.local.env, Git-ignored). Answered keys go into the session. Missing keys
// become a standing instruction to ask once, one question per reply, and save each answer with profile.mjs.
const profile = readProfile(root);
const missing = missingKeys(profile);
const answered = Object.entries(profile).filter(([, v]) => v !== 'skipped');
if (answered.length) parts.push(`## User profile (.agents/profile.local.env, private)\n\n${answered.map(([k, v]) => `- ${k}: ${v}`).join('\n')}\n\nTIMEZONE is where this user is. Pasted chat times are in it. USER_NAME is how to address them.`);
if (missing.length) {
  parts.push(`## Start-up questions (profile not complete)\n\nBefore anything else in this session, ask these once, one question per reply, in this order. Start your first reply with the first question, even if the user made a request: do the request after the last answer. Give a recommendation with each. Save the answer with \`node working-styles/default/scripts/profile.mjs set <KEY> <value>\`; "skip" saves \`skipped\` so it is not asked again. A refused value: say why and ask again.\n\n${missing.map((k) => `- ${k}: ${KEYS[k].hint}`).join('\n')}`);
}

if (parts.length) {
  const additionalContext = `Loaded by the SessionStart hook. Do not ask the user to read these.\n\n${parts.join('\n\n')}`;
  process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'SessionStart', additionalContext } }));
}

#!/usr/bin/env node
// Discuss mode: while it is on, file changes in this repo are blocked until the user says "go".
// One script, two hook events. It is a personal option: turn it on in your git-ignored .claude/settings.local.json.
//   UserPromptSubmit  A message containing the word "discuss" turns it on ("discussed" and "discussion" do not).
//                     "add to discuss" and "the To discuss table" name the table in status.md, so they do not either.
//                     A message starting with "go" turns it off. "approved" does not: approving one item queues it.
//   PreToolUse        While on, blocks Edit, Write, NotebookEdit and file-changing Bash. Exit 2 = refused, the reason goes to the agent.
//                     Proof mode: a message starting with "proof"/"prove", or containing "show me the proof", blocks file
//                     changes for that one turn. The next message clears it. The agent shows evidence and edits nothing.
// State is one git-ignored file: .agents/discuss.flag ("on" for discuss, "proof" for one turn).
// Limits:
//   - Bash is matched by pattern. A script that writes files by itself (for example `node build.mjs`) passes.
//   - Text inside a command counts too: `echo "git commit"` is refused. When unsure, the hook blocks.
//   - A pasted brief turns it on only if the pasted text contains the word "discuss".
//   - A message starting with "go" turns it off even if it also contains "discuss".
//   - A failure inside this hook lets the call through. It never blocks by accident.
// Rule: working-styles/default/AGENTS.md, "Keywords".

import { readFileSync, writeFileSync, rmSync, existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';

const ON = /\bdiscuss\b/i;
// The "To discuss" table of status.md, named as a place to put something. "I want to discuss" is not one.
const TABLE = /\badd\s+(?:(?:it|this|that|these|those|them)\s+)?to\s+(?:the\s+)?(?:to\s+)?discuss\b|\bto discuss (?:table|section|list)\b/gi;
const OFF = /^\s*go\b/i;
// A standalone "go" on the last line also turns it off ("let's go" in a sentence does not).
const OFF_LAST_LINE = /(^|\n)\s*go\s*[.!]?\s*$/i;
// Blocks that arrive inside the prompt but are not typed by the user. Their text must not turn a mode on or off.
// The closing tag may carry attributes (`</pasted_content id="2b1b">`), so it matches up to the `>`.
const NOT_TYPED = /<(ide_selection|ide_opened_file|pasted_content|system-reminder|task-notification|agent-message)\b[^>]*>[\s\S]*?<\/\1\b[^>]*>/gi;
// Proof is common in briefs and agent reports, so it counts only at the start of a message or as "show me the proof".
const PROOF = /^\s*(proof|prove)\b|\bshow me the (proof|prove)\b/i;

// Bash commands that change files, history or outside systems. Read-only commands are not listed.
const WRITES = [
  /(^|[^<>&0-9=])>{1,2}(?!=[\s\d])\s*[^\s&>|]/,       // redirect to a file (after the allowed ones are removed). `=>` is an arrow and `>= 5` a comparison.
  /\b(sed|perl)\s+(-\w*\s+)*-\w*i/,                     // in-place edit
  /\btee\b/,
  /(?<![\w-])(rm|mv|cp|mkdir|rmdir|touch|ln|chmod|truncate)\s/, // not after "-": `grep -ln` is a flag, not the ln command
  /\bgit\s+(add|commit|push|checkout|switch|reset|restore|stash|merge|rebase|cherry-pick|revert|rm|mv|tag|branch\s+-[dDmM]|worktree(?!\s+list\b))\b/,
  /\bgh\s+(issue|pr)\s+(create|edit|close|comment|merge|develop|reopen)\b/,
  /\bnpm\s+(install|i|uninstall|update)\b/,
];

export function flagPath(projectDir) {
  return path.join(projectDir, '.agents', 'discuss.flag'); // .agents/ is git-ignored
}

// What to do with a user message: 'on', 'off', 'proof' or null.
export function promptAction(raw) {
  const prompt = raw.replace(NOT_TYPED, ' ');
  if (OFF.test(prompt) || OFF_LAST_LINE.test(prompt)) return 'off';
  if (ON.test(prompt.replace(TABLE, ' '))) return 'on';
  if (PROOF.test(prompt)) return 'proof';
  return null;
}

// Redirects that write nothing: to /dev/null, or file descriptors (2>&1).
function withoutHarmlessRedirects(cmd) {
  return cmd.replace(/\d*>{1,2}\s*\/dev\/null/g, ' ').replace(/\d*>&\d+/g, ' ');
}

// `mkdir` with only plain absolute paths in the temp folder, none of them in the repo. Anything less clear stays blocked.
function withoutTempMkdir(cmd, projectDir) {
  const real = (p) => p.replace(/^\/private(?=\/tmp\/)/, '');
  const root = real(path.resolve(projectDir));
  return cmd.replace(/\bmkdir((?:\s+-p)?)((?:[ \t]+(?:\/private)?\/tmp\/[\w./-]+)+)(?=\s*(?:$|[;&|\n]))/g, (all, _p, args) => {
    const inRepo = args.trim().split(/\s+/).map((p) => real(path.resolve(p))).some((p) => !p.startsWith('/tmp/') || p === root || p.startsWith(root + path.sep));
    return inRepo ? all : ' ';
  });
}

export function bashWrites(cmd, projectDir = process.cwd()) {
  const c = withoutTempMkdir(withoutHarmlessRedirects(cmd), projectDir);
  return WRITES.some((re) => re.test(c));
}

// A reason string if the call must be refused, else ''.
export function refusal(tool, input, projectDir) {
  if (tool === 'Bash') {
    return bashWrites(String(input.command ?? ''), projectDir) ? 'this command changes files or history' : '';
  }
  if (tool === 'Edit' || tool === 'Write' || tool === 'NotebookEdit') {
    const target = path.resolve(String(input.file_path ?? input.notebook_path ?? ''));
    const root = path.resolve(projectDir) + path.sep;
    return target.startsWith(root) ? `${path.relative(projectDir, target)} is in the repo` : '';
  }
  return '';
}

function main() {
  const input = JSON.parse(readFileSync(0, 'utf8'));
  const dir = process.env.CLAUDE_PROJECT_DIR || process.cwd();
  const flag = flagPath(dir);
  if (input.hook_event_name === 'UserPromptSubmit') {
    const act = promptAction(String(input.prompt ?? ''));
    const state = existsSync(flag) ? readFileSync(flag, 'utf8').trim() : '';
    if (state === 'proof' && act !== 'proof') rmSync(flag); // proof lasts one turn
    if (act === 'on' || act === 'proof') mkdirSync(path.dirname(flag), { recursive: true });
    if (act === 'on') {
      writeFileSync(flag, 'on\n');
      console.log('Discuss mode is on: file changes are blocked until the user says "go". "approved" does not turn it off: it only queues the item.');
    } else if (act === 'proof') {
      if (state !== 'on') writeFileSync(flag, 'proof\n'); // discuss mode stays on if it was on
      console.log('Proof mode: show the evidence (quote the source and line). File changes are blocked for this turn.');
    } else if (act === 'off' && existsSync(flag)) {
      rmSync(flag);
      console.log('Discuss mode is off: the user said "go". Do the queued checklist, nothing else.');
    }
    return 0;
  }
  if (input.hook_event_name === 'PreToolUse' && existsSync(flag)) {
    const why = refusal(input.tool_name, input.tool_input ?? {}, dir);
    if (why) {
      const mode = readFileSync(flag, 'utf8').trim() === 'proof' ? 'proof mode is on' : 'discuss mode is on';
      console.error(`Blocked: ${mode} and ${why}. Queue the change and wait for the user to say "go".`);
      return 2;
    }
  }
  return 0;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  let code = 0;
  try { code = main(); } catch { code = 0; }
  process.exit(code);
}

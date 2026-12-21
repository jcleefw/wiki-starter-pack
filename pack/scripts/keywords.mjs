#!/usr/bin/env node
// The keyword hook. One script, two Claude Code hook events (see .claude/settings.json):
//   UserPromptSubmit  Reads the user's message and prints what a keyword asks of the agent.
//                     "discuss" anywhere as a word turns discuss mode on. A message starting with "go" turns it off.
//                     "proof" or "prove" at the start, or "show me the proof", blocks file changes for that one turn.
//                     Any other keyword counts at the start of a message and only prints its action.
//   PreToolUse        While discuss or proof mode is on, refuses Edit, Write, NotebookEdit and file-changing Bash.
//                     Exit 2 refuses the call, and the reason goes to the agent.
// Keywords come from `keywords` in wiki.config.json, then the user's own .agents/keywords.local.json,
// which wins on the same word. The mode state is the git-ignored .agents/discuss.local.flag.
// Limits:
//   - Bash is matched by pattern. A script that writes files by itself passes.
//   - A failure inside this hook lets the call through. It never blocks by accident.
// Where hooks do not run, AGENTS.md "Keywords" is the fallback.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_CONFIG, DEFAULT_ROOT, loadConfig } from './lib.mjs';

export const LOCAL_FILE = '.agents/keywords.local.json';
export const FLAG_FILE = '.agents/discuss.local.flag';

const DISCUSS = /\bdiscuss\b/i;
const OFF = /^\s*go\b/i;
// A standalone "go" on the last line also turns it off ("let's go" in a sentence does not).
const OFF_LAST_LINE = /(^|\n)\s*go\s*[.!]?\s*$/i;
const PROOF = /^\s*(proof|prove)\b|\bshow me the (proof|prove)\b/i;
// Blocks that arrive inside the prompt but are not typed by the user. Their text never counts.
const NOT_TYPED = /<(ide_selection|ide_opened_file|pasted_content|system-reminder|task-notification|agent-message)\b[^>]*>[\s\S]*?<\/\1\b[^>]*>/gi;

// Bash commands that change files or history. Read-only commands are not listed.
const WRITES = [
  /(^|[^<>&0-9=])>{1,2}\s*[^\s&>|]/, // a redirect to a file
  /\b(sed|perl)\s+(-\w*\s+)*-\w*i/, // in-place edit
  /\btee\b/,
  /(?<![\w-])(rm|mv|cp|mkdir|rmdir|touch|ln|chmod|truncate)\s/,
  /\bgit\s+(add|commit|push|checkout|switch|reset|restore|stash|merge|rebase|cherry-pick|revert|rm|mv|tag|branch\s+-[dDmM]|worktree)\b/,
  /\bnpm\s+(install|i|uninstall|update)\b/,
];

// The keywords in force: the wiki's, then the user's own on top. A note says what was skipped.
export function loadKeywords(root = DEFAULT_ROOT) {
  let keywords = { ...DEFAULT_CONFIG.keywords };
  let note = '';
  try {
    keywords = { ...loadConfig(root).keywords };
  } catch (e) {
    note = `${e.message}. The default keywords apply.`;
  }
  const file = path.join(root, LOCAL_FILE);
  if (fs.existsSync(file)) {
    try {
      const own = JSON.parse(fs.readFileSync(file, 'utf8'));
      if (own === null || typeof own !== 'object' || Array.isArray(own)) throw new Error('it must be one JSON object');
      for (const [word, action] of Object.entries(own)) {
        if (typeof action === 'string' && action.trim() && word.trim()) keywords[word.trim()] = action.trim();
      }
    } catch (e) {
      note = `${LOCAL_FILE} was skipped: ${e.message}. Tell the user.`;
    }
  }
  return { keywords, note };
}

// Does the message start with this word, followed by a space, punctuation or the end?
function startsWithWord(prompt, word) {
  const text = prompt.trimStart().toLowerCase();
  const w = word.toLowerCase();
  return text.startsWith(w) && !/[\p{L}\p{N}]/u.test(text.charAt(w.length));
}

// What a message asks for: { mode: 'on'|'off'|'proof'|null, word, action } or null.
export function promptAction(raw, keywords) {
  const prompt = String(raw).replace(NOT_TYPED, ' ');
  if (OFF.test(prompt) || OFF_LAST_LINE.test(prompt)) return { mode: 'off' };
  if (keywords.discuss && DISCUSS.test(prompt)) return { mode: 'on', word: 'discuss', action: keywords.discuss };
  if (keywords.proof && PROOF.test(prompt)) return { mode: 'proof', word: 'proof', action: keywords.proof };
  const words = Object.keys(keywords).filter((w) => w !== 'discuss' && w !== 'proof').sort((a, b) => b.length - a.length);
  const word = words.find((w) => startsWithWord(prompt, w));
  return word ? { mode: null, word, action: keywords[word] } : null;
}

function withoutHarmlessRedirects(cmd) {
  return cmd.replace(/\d*>{1,2}\s*\/dev\/null/g, ' ').replace(/\d*>&\d+/g, ' ');
}

export const bashWrites = (cmd) => WRITES.some((re) => re.test(withoutHarmlessRedirects(cmd)));

// A reason if the tool call changes a file in the wiki, else ''.
export function refusal(tool, input, root) {
  if (tool === 'Bash') return bashWrites(String(input.command ?? '')) ? 'this command changes files or history' : '';
  if (tool === 'Edit' || tool === 'Write' || tool === 'NotebookEdit') {
    const target = path.resolve(String(input.file_path ?? input.notebook_path ?? ''));
    return target.startsWith(path.resolve(root) + path.sep) ? `${path.relative(root, target)} is in the wiki` : '';
  }
  return '';
}

// Runs one hook event. Returns { code, out, err }: code 2 refuses a tool call.
export function handle(input, root) {
  const flag = path.join(root, FLAG_FILE);
  const state = fs.existsSync(flag) ? fs.readFileSync(flag, 'utf8').trim() : '';
  if (input.hook_event_name === 'UserPromptSubmit') {
    const { keywords, note } = loadKeywords(root);
    const act = promptAction(input.prompt ?? '', keywords);
    const lines = note ? [note] : [];
    if (state === 'proof' && act?.mode !== 'proof') fs.rmSync(flag); // proof lasts one turn
    if (act?.mode === 'on') {
      fs.mkdirSync(path.dirname(flag), { recursive: true });
      fs.writeFileSync(flag, 'on\n');
      lines.push(`Discuss mode is on: ${act.action} File changes are blocked until then.`);
    } else if (act?.mode === 'proof') {
      fs.mkdirSync(path.dirname(flag), { recursive: true });
      if (state !== 'on') fs.writeFileSync(flag, 'proof\n'); // discuss mode stays on if it was on
      lines.push(`Proof mode: ${act.action} File changes are blocked for this turn.`);
    } else if (act?.mode === 'off' && state) {
      fs.rmSync(flag, { force: true });
      lines.push('Discuss mode is off: the user said "go". Do the queued items, nothing else.');
    } else if (act?.word) {
      lines.push(`Keyword "${act.word}": ${act.action}`);
    }
    return { code: 0, out: lines.join('\n'), err: '' };
  }
  if (input.hook_event_name === 'PreToolUse' && state) {
    const why = refusal(input.tool_name, input.tool_input ?? {}, root);
    if (why) {
      const mode = state === 'proof' ? 'proof mode is on' : 'discuss mode is on';
      return { code: 2, out: '', err: `Blocked: ${mode} and ${why}. Queue the change and wait for the user to say "go".` };
    }
  }
  return { code: 0, out: '', err: '' };
}

function main() {
  const root = process.env.CLAUDE_PROJECT_DIR || DEFAULT_ROOT;
  const r = handle(JSON.parse(fs.readFileSync(0, 'utf8')), root);
  if (r.out) console.log(r.out);
  if (r.err) console.error(r.err);
  return r.code;
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) {
  let code = 0;
  try { code = main(); } catch { code = 0; }
  process.exit(code);
}

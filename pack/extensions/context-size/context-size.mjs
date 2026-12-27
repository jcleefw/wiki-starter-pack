#!/usr/bin/env node
// Optional extension. UserPromptSubmit hook that prints the context size on every prompt and warns at
// fixed sizes, so the agent wraps up before compaction. It never blocks: it always exits 0.
//
// On in a wiki when CONTEXT_SIZE is in `rules.on` in wiki.config.json, and silent otherwise.
// `--always` skips that check, for a machine that wires the hook in its own git-ignored settings.
//
// A message starting with "go" also prints a break-point line: write the handoff, then offer to compact.
// Not covered: a finished pipeline stage (no hook event for it).
//
// Below the first size: only the size line. Then one warning at the first size and one at every step.
// Each step prints once per session and is logged to .agents/context-warnings.local.jsonl (Git ignores it).
// A warning is "ignored" when the agent's next replies never mention compacting.
// The third ignored warning in a session prints PERFORMANCE VIOLATION. It is for audit analysis and blocks nothing.
//
// Sizes, in tokens. Highest priority first:
//   1. env CONTEXT_WARN_TOKENS (first warning) and CONTEXT_STEP_TOKENS (step between warnings)
//   2. contextSize.warnAt and contextSize.step in wiki.config.json
//   3. 180000 and 30000, which suit a window of about 200K. A model with a smaller window needs smaller numbers.
//
// Input (stdin): JSON with `transcript_path`, `session_id` and `prompt`.
// Size = input + cache read + cache write tokens of the last main-thread assistant message.
// The transcript format is Claude Code's and is not documented, so any failure prints nothing.
//
// Report: `node extensions/context-size/context-size.mjs --report` prints ignored warnings per session.
// Root: `--root <dir>`, else CLAUDE_PROJECT_DIR, else the current folder.

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { readProfile } from '../../scripts/profile.mjs';
import { readConfig, optionsOn } from '../../scripts/rules.mjs';

export const OPTION = 'CONTEXT_SIZE';
export const DEFAULTS = Object.freeze({ warnAt: 180000, step: 30000 });
export const LOG_FILE = '.agents/context-warnings.local.jsonl';
const MAX_IGNORED = 2; // more than this is a violation
const TAIL_BYTES = 1024 * 1024;

const positive = (v) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : null;
};

// The first warning size and the step, from env, then config, then the defaults. A bad number is skipped.
export function thresholds(config = {}, env = process.env) {
  const c = config.contextSize && typeof config.contextSize === 'object' ? config.contextSize : {};
  return {
    warnAt: positive(env.CONTEXT_WARN_TOKENS) ?? positive(c.warnAt) ?? DEFAULTS.warnAt,
    step: positive(env.CONTEXT_STEP_TOKENS) ?? positive(c.step) ?? DEFAULTS.step,
  };
}

// The starter-pack workshop keeps its records in workshop/. A wiki keeps status.md at its root.
export const isWorkshop = (root) => fs.existsSync(path.join(root, 'workshop', 'decisions.md'));

export function recordPaths(root) {
  if (isWorkshop(root)) {
    return { status: 'workshop/status.md', decisions: 'workshop/decisions.md', rule: 'AGENTS.md, "Compact at break points"' };
  }
  return { status: 'status.md', decisions: "the knowledge area's decisions.md", rule: 'run: node scripts/rules.mjs print context' };
}

export function lastContextTokens(text) {
  const lines = text.split('\n');
  for (let i = lines.length - 1; i >= 0; i--) {
    if (!lines[i]) continue;
    let d;
    try { d = JSON.parse(lines[i]); } catch { continue; }
    if (d.type !== 'assistant' || d.isSidechain) continue;
    const u = d.message && d.message.usage;
    if (!u) continue;
    return (u.input_tokens || 0) + (u.cache_read_input_tokens || 0) + (u.cache_creation_input_tokens || 0);
  }
  return null;
}

export function readFrom(file, start) {
  const size = fs.statSync(file).size;
  const from = Math.min(Math.max(0, start), size);
  const fd = fs.openSync(file, 'r');
  try {
    const buf = Buffer.alloc(size - from);
    fs.readSync(fd, buf, 0, buf.length, from);
    return buf.toString('utf8');
  } finally {
    fs.closeSync(fd);
  }
}

export function readTail(file) {
  return readFrom(file, fs.statSync(file).size - TAIL_BYTES);
}

// Step index of a size: 0 at the first size, 1 one step later, and so on. -1 below the first size.
export function stepOf(tokens, first = DEFAULTS.warnAt, step = DEFAULTS.step) {
  if (tokens === null || tokens < first) return -1;
  return Math.floor((tokens - first) / step);
}

// Text of main-thread assistant replies in a transcript slice.
export function assistantText(text) {
  const out = [];
  for (const line of text.split('\n')) {
    if (!line) continue;
    let d;
    try { d = JSON.parse(line); } catch { continue; }
    if (d.type !== 'assistant' || d.isSidechain || !d.message) continue;
    const c = d.message.content;
    if (typeof c === 'string') out.push(c);
    else if (Array.isArray(c)) for (const b of c) if (b && b.type === 'text') out.push(b.text);
  }
  return out.join('\n');
}

export function mentionsCompact(text) {
  return /compact/i.test(text);
}

export function readLog(file) {
  if (!fs.existsSync(file)) return [];
  return fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map((l) => {
    try { return JSON.parse(l); } catch { return null; }
  }).filter(Boolean);
}

function appendLog(file, entry) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.appendFileSync(file, JSON.stringify(entry) + '\n');
}

// Latest state per (session, step) from an append-only log.
export function entriesOf(log, session) {
  const by = new Map();
  for (const e of log) if (e.session === session && e.step !== undefined) by.set(e.step, { ...(by.get(e.step) || {}), ...e });
  return [...by.values()].sort((a, b) => a.step - b.step);
}

export function ignoredCount(entries) {
  return entries.filter((e) => e.ignored === true).length;
}

export function sizeLine(tokens) {
  return `Context size: about ${Math.round(tokens / 1000)}K tokens.`;
}

// A reader commits nothing, so a reader's handoff stays uncommitted.
const isReader = (role) => role === 'reader';

// A message starting with "go" ends a decision round: a break point.
export function breakPointLine(prompt, role, root) {
  if (!/^\s*go\b/i.test(String(prompt ?? ''))) return '';
  const p = recordPaths(root);
  const handoff = isReader(role)
    ? `write the handoff into ${p.status} (queued checklist, decisions made, open question). It stays uncommitted at your level.`
    : `write the handoff into ${p.status} (queued checklist, decisions made, open question) and record decisions in ${p.decisions}.`;
  return `Break point: a decision round just ended. Before you start the work, ${handoff} When the work is done, offer to compact (${p.rule}).`;
}

// The two "safe to compact" conditions a script can check: uncommitted changes, and an uncommitted edit to status.md.
// The agent still judges the other two (a question waiting, a decision not recorded). '' when git is not available.
export function safeFacts(root, role) {
  try {
    const git = (...a) => execFileSync('git', ['-C', root, ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    const dirty = git('status', '--porcelain').trim() !== '';
    const judge = 'You judge the other two conditions (a question waiting, a decision not recorded).';
    if (isReader(role)) return `Checked by the hook: uncommitted changes: ${dirty ? 'yes' : 'no'}. status.md edits stay uncommitted at your level and do not block compaction. ${judge}`;
    const statusEdited = git('status', '--porcelain', '--', recordPaths(root).status).trim() !== '';
    return `Checked by the hook: uncommitted changes: ${dirty ? 'yes' : 'no'}. status.md has uncommitted edits: ${statusEdited ? 'yes' : 'no'}. ${judge}`;
  } catch {
    return '';
  }
}

export function message(tokens, step, ignored, facts = '', rule = '') {
  const k = Math.round(tokens / 1000);
  const base = `Context size: about ${k}K tokens (warning step ${step + 1}). Wrap up the current work: compaction comes soon (auto-compact is a per-machine setting and only a safety net). Say whether it is safe to compact${rule ? ` (${rule})` : ''}.${facts ? ' ' + facts : ''}`;
  if (ignored > MAX_IGNORED) return `${base} PERFORMANCE VIOLATION: ${ignored} earlier warnings were ignored. Say the safe-to-compact line now.`;
  if (ignored > 0) return `${base} ${ignored} earlier warning${ignored === 1 ? ' was' : 's were'} ignored.`;
  return base;
}

// Decide what to print and what to log for one prompt. Pure apart from the log file.
export function run({ transcript, session, tokens, size, facts = '', rule = '', warnAt = DEFAULTS.warnAt, step: stepSize = DEFAULTS.step }, logPath) {
  const log = readLog(logPath);
  const entries = entriesOf(log, session);
  const lines = [];
  // 1. Resolve earlier warnings: did the replies since then mention compacting?
  for (const e of entries) {
    if (e.ignored !== undefined || e.offset === undefined) continue;
    const ignored = !mentionsCompact(assistantText(readFrom(transcript, e.offset)));
    appendLog(logPath, { session, step: e.step, ignored, resolved: new Date().toISOString() });
    e.ignored = ignored;
  }
  // 2. Third ignored warning: say so once, even when no new step is due.
  const ignored = ignoredCount(entries);
  if (ignored > MAX_IGNORED && !log.some((e) => e.session === session && e.violationNoted)) {
    appendLog(logPath, { session, violationNoted: true, ignored, at: new Date().toISOString() });
    lines.push(`PERFORMANCE VIOLATION: ${ignored} context warnings were ignored. Say the safe-to-compact line now.`);
  }
  // 3. Warn once per step.
  const step = stepOf(tokens, warnAt, stepSize);
  if (step < 0 || entries.some((e) => e.step === step)) {
    if (tokens !== null) lines.push(sizeLine(tokens));
    return lines.join('\n');
  }
  const out = message(tokens, step, ignored, facts, rule);
  appendLog(logPath, {
    session, step, tokens, offset: size, ignoredBefore: ignored,
    violation: ignored > MAX_IGNORED, at: new Date().toISOString(),
  });
  lines.push(out);
  return lines.join('\n');
}

// The line shown to the user when a warning fires: the size, the step and whether earlier warnings were ignored.
// '' when the output holds no warning (the plain size line stays agent-only).
export function userNotice(out) {
  const m = /about (\d+)K tokens \(warning step (\d+)\)/.exec(out || '');
  const v = /PERFORMANCE VIOLATION/.test(out || '');
  if (!m && !v) return '';
  const ign = /(\d+) earlier warnings? (?:was|were) ignored/.exec(out || '');
  const head = m ? `Context warning: about ${m[1]}K tokens, step ${m[2]}. The agent must say if it is safe to compact.` : 'Context warnings were ignored.';
  const tail = ign ? ` ${ign[1]} earlier warning${ign[1] === '1' ? ' was' : 's were'} ignored.` : '';
  return `${head}${tail}${v ? ' PERFORMANCE VIOLATION.' : ''}`;
}

export function report(logPath) {
  const log = readLog(logPath);
  const sessions = [...new Set(log.map((e) => e.session))];
  return sessions.map((s) => {
    const es = entriesOf(log, s);
    const ign = ignoredCount(es);
    return `${s}  warned ${es.length}  ignored ${ign}  ${ign > MAX_IGNORED ? 'VIOLATION' : 'ok'}`;
  }).join('\n');
}

// Whether the hook should speak: CONTEXT_SIZE is on in the wiki config, or --always was given.
export function isOn(root, always = false) {
  return always || optionsOn(readConfig(root)).has(OPTION);
}

function main() {
  const args = process.argv.slice(2);
  const ri = args.indexOf('--root');
  const root = path.resolve(ri >= 0 ? args[ri + 1] : process.env.CLAUDE_PROJECT_DIR || process.cwd());
  const logPath = path.join(root, LOG_FILE);
  if (args.includes('--report')) {
    console.log(report(logPath) || 'no warnings logged');
    return;
  }
  try {
    if (!isOn(root, args.includes('--always'))) return;
    const input = JSON.parse(fs.readFileSync(0, 'utf8'));
    const role = readProfile(root).USER_TYPE;
    const { warnAt, step } = thresholds(readConfig(root));
    const tokens = lastContextTokens(readTail(input.transcript_path));
    const out = run({
      transcript: input.transcript_path,
      session: input.session_id || 'unknown',
      tokens,
      size: fs.statSync(input.transcript_path).size,
      facts: safeFacts(root, role),
      rule: recordPaths(root).rule,
      warnAt,
      step,
    }, logPath);
    const context = [breakPointLine(input.prompt, role, root), out].filter(Boolean).join('\n');
    const user = userNotice(out);
    if (user) {
      // A warning also goes to the user (systemMessage), so a skipped answer is visible.
      console.log(JSON.stringify({
        systemMessage: user,
        hookSpecificOutput: { hookEventName: 'UserPromptSubmit', additionalContext: context },
      }));
    } else if (context) {
      console.log(context);
    }
  } catch {
    // Silent: a warning hook must never get in the way.
  }
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) {
  main();
  process.exit(0);
}

#!/usr/bin/env node
// UserPromptSubmit hook. Prints the context size on every prompt, and warns at
// fixed sizes so the agent wraps up before compaction. Never blocks: always exit 0.
//
// A message starting with "go" also prints a break-point line: write the handoff, then offer to compact.
// Not covered: a finished pipeline stage (no hook event for it).
//
// Below 180K: only the size line. The agent must not ask about compacting.
// Steps: first at 180K, then every 30K. Each step prints once per session.
// Every warning is logged to .agents/context-warnings.jsonl (git-ignored).
// A warning is "ignored" when the agent's next replies never mention compacting.
// The third ignored warning in a session prints PERFORMANCE VIOLATION. The
// violation is for audit analysis later; it blocks nothing.
//
// Input (stdin): JSON with `transcript_path` and `session_id`.
// Size = input + cache read + cache write tokens of the last main-thread
// assistant message. The transcript format is not documented, so any failure
// prints nothing.
//
// Report: `node working-styles/default/hooks/context-size.mjs --report` prints ignored warnings per session.
// Env: CONTEXT_WARN_TOKENS (default 180000), CONTEXT_STEP_TOKENS (default 30000).

import { readFileSync, statSync, openSync, readSync, closeSync, appendFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { readProfile } from '../scripts/profile.mjs';

const FIRST = Number(process.env.CONTEXT_WARN_TOKENS) || 180000;
const STEP = Number(process.env.CONTEXT_STEP_TOKENS) || 30000;
const MAX_IGNORED = 2; // more than this is a violation
const TAIL_BYTES = 1024 * 1024;
const HERE = dirname(fileURLToPath(import.meta.url));
const LOG = join(HERE, '..', 'context-warnings.jsonl');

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

export function readFrom(path, start) {
  const size = statSync(path).size;
  const from = Math.min(Math.max(0, start), size);
  const fd = openSync(path, 'r');
  try {
    const buf = Buffer.alloc(size - from);
    readSync(fd, buf, 0, buf.length, from);
    return buf.toString('utf8');
  } finally {
    closeSync(fd);
  }
}

export function readTail(path) {
  return readFrom(path, statSync(path).size - TAIL_BYTES);
}

// Step index of a size: 0 at FIRST, 1 at FIRST+STEP, ... -1 below FIRST.
export function stepOf(tokens, first = FIRST, step = STEP) {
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

export function readLog(path = LOG) {
  if (!existsSync(path)) return [];
  return readFileSync(path, 'utf8').split('\n').filter(Boolean).map((l) => {
    try { return JSON.parse(l); } catch { return null; }
  }).filter(Boolean);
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

// A message starting with "go" ends a decision round: a break point (AGENTS.md, "Compact at break points").
const lowLevel = (userType) => userType === 'reader' || userType === 'contributor';

export function breakPointLine(prompt, userType) {
  if (!/^\s*go\b/i.test(String(prompt ?? ''))) return '';
  const handoff = lowLevel(userType) ? 'write the handoff into workshop/status.md (queued checklist, decisions made, open question). It stays uncommitted at your level.' : 'write the handoff into workshop/status.md (queued checklist, decisions made, open question) and record decisions in workshop/decisions.md.';
  return `Break point: a decision round just ended. Before you start the work, ${handoff} When the work is done, offer to compact (AGENTS.md, "Compact at break points").`;
}

// The two "safe to compact" conditions a script can check: uncommitted changes, and an uncommitted edit to status.md.
// The agent still judges the other two (a question waiting, a decision not recorded). '' when git is not available.
export function safeFacts(dir, userType = readProfile(dir).USER_TYPE) {
  try {
    const git = (...a) => execFileSync('git', ['-C', dir, ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    const dirty = git('status', '--porcelain').trim() !== '';
    if (lowLevel(userType)) return `Checked by the hook: uncommitted changes: ${dirty ? 'yes' : 'no'}. status.md edits stay uncommitted at your level and do not block compaction. You judge the other two conditions (a question waiting, a decision not recorded).`;
    const statusEdited = git('status', '--porcelain', '--', 'workshop/status.md').trim() !== '';
    return `Checked by the hook: uncommitted changes: ${dirty ? 'yes' : 'no'}. status.md has uncommitted edits: ${statusEdited ? 'yes' : 'no'}. You judge the other two conditions (a question waiting, a decision not recorded).`;
  } catch {
    return '';
  }
}

export function message(tokens, step, ignored, facts = '') {
  const k = Math.round(tokens / 1000);
  const base = `Context size: about ${k}K tokens (warning step ${step + 1}). Wrap up the current work: compaction comes soon (auto-compact is a per-machine setting and only a safety net). Say whether it is safe to compact (AGENTS.md, "Context size").${facts ? ' ' + facts : ''}`;
  if (ignored > MAX_IGNORED) return `${base} PERFORMANCE VIOLATION: ${ignored} earlier warnings were ignored. Say the safe-to-compact line now.`;
  if (ignored > 0) return `${base} ${ignored} earlier warning${ignored === 1 ? ' was' : 's were'} ignored.`;
  return base;
}

// Decide what to print and what to log for one prompt. Pure apart from the log path.
export function run({ transcript, session, tokens, size, facts = '' }, logPath = LOG) {
  const log = readLog(logPath);
  const entries = entriesOf(log, session);
  const lines = [];
  // 1. Resolve earlier warnings: did the replies since then mention compacting?
  for (const e of entries) {
    if (e.ignored !== undefined || e.offset === undefined) continue;
    const ignored = !mentionsCompact(assistantText(readFrom(transcript, e.offset)));
    appendFileSync(logPath, JSON.stringify({ session, step: e.step, ignored, resolved: new Date().toISOString() }) + '\n');
    e.ignored = ignored;
  }
  // 2. Third ignored warning: say so once, even when no new step is due.
  const ignored = ignoredCount(entries);
  if (ignored > MAX_IGNORED && !log.some((e) => e.session === session && e.violationNoted)) {
    appendFileSync(logPath, JSON.stringify({ session, violationNoted: true, ignored, at: new Date().toISOString() }) + '\n');
    lines.push(`PERFORMANCE VIOLATION: ${ignored} context warnings were ignored. Say the safe-to-compact line now.`);
  }
  // 3. Warn once per step.
  const step = stepOf(tokens);
  if (step < 0 || entries.some((e) => e.step === step)) {
    if (tokens !== null) lines.push(sizeLine(tokens));
    return lines.join('\n');
  }
  const out = message(tokens, step, ignored, facts);
  appendFileSync(logPath, JSON.stringify({
    session, step, tokens, offset: size, ignoredBefore: ignored,
    violation: ignored > MAX_IGNORED, at: new Date().toISOString(),
  }) + '\n');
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

export function report(logPath = LOG) {
  const log = readLog(logPath);
  const sessions = [...new Set(log.map((e) => e.session))];
  return sessions.map((s) => {
    const es = entriesOf(log, s);
    const ign = ignoredCount(es);
    return `${s}  warned ${es.length}  ignored ${ign}  ${ign > MAX_IGNORED ? 'VIOLATION' : 'ok'}`;
  }).join('\n');
}

if (import.meta.url === `file://${process.argv[1]}`) {
  if (process.argv.includes('--report')) {
    console.log(report() || 'no warnings logged');
    process.exit(0);
  }
  try {
    const input = JSON.parse(readFileSync(0, 'utf8'));
    const root = process.env.CLAUDE_PROJECT_DIR || process.cwd();
    const bp = breakPointLine(input.prompt, readProfile(root).USER_TYPE);
    const tokens = lastContextTokens(readTail(input.transcript_path));
    const out = run({
      transcript: input.transcript_path,
      session: input.session_id || 'unknown',
      tokens,
      size: statSync(input.transcript_path).size,
      facts: safeFacts(root),
    });
    const context = [bp, out].filter(Boolean).join('\n');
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
  process.exit(0);
}

#!/usr/bin/env node
// Model guard: asks the user before an agent starts on an expensive model, so experiments stay cheap.
// PreToolUse on Agent, Task, Workflow and Bash. A personal option: turn it on in your git-ignored .claude/settings.local.json.
// Set CLAUDE_CODE_SUBAGENT_MODEL there too, and deny Agent(fork): a fork always runs on the main model.
//   Agent     The model is the one passed, else the agent definition's, else CLAUDE_CODE_SUBAGENT_MODEL.
//             It asks when that is expensive, inherited or unset. Explore and Plan ignore the variable, so they need a model.
//   Workflow  Asks when the script names an expensive model.
//   Bash      Asks before `claude -p` with no --model, or with an expensive one.
// Limits:
//   - A plugin agent's definition is not read, so a model pinned there passes.
//   - A workflow run by name or path, and `claude -p` inside a script file, are not seen.
//   - A failure here prints nothing and lets the call through.
// Tests: node --test working-styles/default/hooks/test/
import { readFileSync, readdirSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const EXPENSIVE = /opus|fable|mythos|^best/i;
const IGNORES_DEFAULT = new Set(['Explore', 'Plan']);

// The `model:` line of the definition named `type`, searched in each agents folder. Null when none sets one.
export function definedModel(type, dirs) {
  for (const dir of dirs) {
    let files;
    try { files = readdirSync(dir, { recursive: true }).filter((f) => f.endsWith('.md')); } catch { continue; }
    for (const file of files) {
      const head = readFileSync(path.join(dir, file), 'utf8').match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? '';
      const name = head.match(/^name:\s*["']?([^"'\r\n]+?)["']?\s*$/m)?.[1] ?? path.basename(file, '.md');
      if (name === type) return head.match(/^model:\s*["']?([^"'\s#]+)/m)?.[1] ?? null;
    }
  }
  return null;
}

// Why an Agent call needs the user's yes, or null.
export function agentReason(input, { dirs = [], fallback } = {}) {
  const type = input.subagent_type ?? 'general-purpose';
  if (type === 'fork') return 'A fork runs on the main chat model.';
  const pinned = input.model || definedModel(type, dirs);
  if (!pinned && IGNORES_DEFAULT.has(type)) return `${type} ignores the default model and runs on the main chat model.`;
  const model = pinned || fallback;
  if (!model || model === 'inherit') return `${type} would run on the main chat model.`;
  return EXPENSIVE.test(model) ? `${type} would run on ${model}.` : null;
}

export function workflowReason(input) {
  const named = String(input.script ?? '').match(/\bmodel\s*:\s*['"`]([^'"`]*(?:opus|fable|mythos|best)[^'"`]*)['"`]/i)?.[1];
  return named ? `The workflow names the model ${named}.` : null;
}

export function bashReason(command) {
  for (const part of String(command).split(/&&|\|\||[;|\n]/)) {
    const words = part.trim().split(/\s+/);
    // Skip leading VAR=value settings to find the program.
    while (/^\w+=/.test(words[0] ?? '')) words.shift();
    if (path.basename(words[0] ?? '') !== 'claude' || !words.some((w) => w === '-p' || w === '--print')) continue;
    const model = part.match(/--model[=\s]+["']?([^\s"']+)/)?.[1];
    if (!model) return 'This headless run names no model. Add --model.';
    if (EXPENSIVE.test(model)) return `This headless run uses ${model}.`;
  }
  return null;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    let raw = '';
    process.stdin.setEncoding('utf8');
    for await (const chunk of process.stdin) raw += chunk;
    const { tool_name: tool, tool_input: input = {}, cwd } = JSON.parse(raw);
    const project = process.env.CLAUDE_PROJECT_DIR ?? cwd ?? '.';
    const reason =
      tool === 'Bash' ? bashReason(input.command)
      : tool === 'Workflow' ? workflowReason(input)
      : agentReason(input, {
        dirs: [path.join(project, '.claude/agents'), path.join(os.homedir(), '.claude/agents')],
        fallback: process.env.CLAUDE_CODE_SUBAGENT_MODEL,
      });
    if (reason) {
      console.log(JSON.stringify({
        hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'ask', permissionDecisionReason: `Model guard: ${reason}` },
      }));
    }
  } catch { /* never block the call */ }
}

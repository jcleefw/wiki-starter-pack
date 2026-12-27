#!/usr/bin/env node
// PreToolUse on Bash: asks the user before a command that changes the branch (BRANCH_SWITCH_ASK).
//   Reason: updating a record or trimming a file never needs a new branch, and the user was not told.
//   A prompt shows the command, so the user says yes or no. It never blocks by itself.
// A failure here prints nothing and lets the command run.
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// True when one command line moves HEAD to another branch: git switch, git checkout (not `--` file restores), gh pr checkout.
export function switchesBranch(command) {
  return String(command)
    .split(/&&|\|\||[;|\n]/)
    .some((part) => {
      const words = part.trim().split(/\s+/);
      if (words[0] === 'gh') return words[1] === 'pr' && words[2] === 'checkout';
      if (words[0] !== 'git') return false;
      // Skip git's own options (-C <dir>, -c k=v, --no-pager) to find the subcommand.
      let i = 1;
      while (i < words.length && words[i].startsWith('-')) i += ['-C', '-c'].includes(words[i]) ? 2 : 1;
      const sub = words[i];
      if (sub === 'switch') return true;
      return sub === 'checkout' && !words.slice(i + 1).includes('--');
    });
}

export const REASON =
  'This command changes the branch. Say the branch and why before switching. Work for the open branch stays on it unless the user says otherwise.';

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    let raw = '';
    process.stdin.setEncoding('utf8');
    for await (const chunk of process.stdin) raw += chunk;
    const command = JSON.parse(raw)?.tool_input?.command ?? '';
    if (switchesBranch(command)) {
      console.log(JSON.stringify({
        hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'ask', permissionDecisionReason: REASON },
      }));
    }
  } catch { /* never block the command */ }
}

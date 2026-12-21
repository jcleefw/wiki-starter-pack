#!/usr/bin/env node
// UserPromptSubmit: while the private profile is incomplete, remind the agent on every message to ask the next
// start-up question first. Silent once all keys are answered. Reason: the SessionStart text can be saved to a file
// and missed, so any message re-triggers the check (AGENTS.md, "Working with the user").
// A failure here prints nothing and never blocks the prompt.
import { KEYS, missingKeys, readProfile } from '../scripts/profile.mjs';

try {
  const missing = missingKeys(readProfile());
  if (missing.length) {
    const [key] = missing;
    console.log(
      `Start-up question pending. Before doing the user's request, ask this one question first, with a recommendation: ${key} (${KEYS[key].hint}). ` +
        `If the user's message is the answer, save it with \`node working-styles/default/scripts/profile.mjs set ${key} <value>\` and ask the next missing key (${missing.slice(1).join(', ') || 'none left'}). ` +
        `"skip" saves \`skipped\`. When none is left, do the user's original request.`,
    );
  }
} catch {
  // never block the prompt
}

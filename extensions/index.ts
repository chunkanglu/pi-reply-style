import { readFileSync } from "node:fs";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

export const SECTION = "reply_style";
export const MAX_POLICY_CHARS = 1800;

// One source for automatic injection and the portable skill. No per-turn disk I/O.
export const policy = readFileSync(
  new URL("../skills/reply-style/rules.md", import.meta.url),
  "utf8",
).trim();

if (!policy || policy.length > MAX_POLICY_CHARS) {
  throw new Error(`Reply-style policy must contain 1–${MAX_POLICY_CHARS} characters.`);
}

export default function replyStyle(pi: ExtensionAPI) {
  pi.on("before_agent_start", (event) => {
    const options = event.systemPromptOptions;
    // A stable named section replaces itself, rather than adding chat messages.
    options.sections[SECTION] = policy;

    // Respect an earlier extension's opaque override, which bypasses sections.
    if (options.forceSystemPrompt !== undefined) {
      const block = `<${SECTION}>\n${policy}\n</${SECTION}>`;
      if (!options.forceSystemPrompt.includes(block)) {
        options.forceSystemPrompt += `\n\n${block}`;
      }
    }
  });
}

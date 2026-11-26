import { readFileSync } from "node:fs";

const policy = readFileSync(new URL("../skills/reply-style/rules.md", import.meta.url), "utf8").trim();
console.log(`${policy.length} characters; ~${Math.ceil(policy.length / 4)} tokens (characters / 4 heuristic, not a tokenizer measurement).`);

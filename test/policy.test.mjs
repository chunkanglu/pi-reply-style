import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import replyStyle, { policy, SECTION, MAX_POLICY_CHARS } from "../extensions/index.ts";

function setup() {
  const handlers = new Map();
  replyStyle({ on: (name, fn) => handlers.set(name, fn) });
  assert.deepEqual([...handlers.keys()], ["before_agent_start"]);
  return handlers.get("before_agent_start");
}
function event(messageType = "user") {
  return { messageType, prompt: "Explain the change.", systemPromptOptions: {
    sections: { existing: "Keep this." }, appendSystemPrompt: "Keep append.",
  }};
}

test("policy is shared, nonempty, and within its hard character budget", () => {
  assert.equal(policy, readFileSync(new URL("../skills/reply-style/rules.md", import.meta.url), "utf8").trim());
  assert.ok(policy.length > 0 && policy.length <= MAX_POLICY_CHARS);
  for (const term of ["self-contained", "Fact", "Inference", "Assumption", "Unknown", "unperformed", "ASD-STE100"]) {
    assert.ok(policy.includes(term), term);
  }
});

test("every run, including custom-message runs, gets the policy without changing input", () => {
  const inject = setup();
  for (const kind of ["user", "custom"]) {
    const input = event(kind);
    assert.equal(inject(input), undefined); // no new transcript message
    assert.equal(input.systemPromptOptions.sections[SECTION], policy);
    assert.equal(input.systemPromptOptions.sections.existing, "Keep this.");
    assert.equal(input.systemPromptOptions.appendSystemPrompt, "Keep append.");
    assert.equal(input.prompt, "Explain the change.");
  }
});

test("repeated hooks replace one section; fresh runs reinject after context resets", () => {
  const inject = setup();
  const input = event();
  input.systemPromptOptions.sections[SECTION] = "stale rules";
  for (let i = 0; i < 100; i++) inject(input);
  assert.equal(input.systemPromptOptions.sections[SECTION], policy);
  assert.equal(Object.keys(input.systemPromptOptions.sections).length, 2);
  const fresh = event();
  inject(fresh);
  assert.equal(fresh.systemPromptOptions.sections[SECTION], policy);
});

test("an earlier opaque system override keeps its content and gains one policy", () => {
  const inject = setup();
  const input = event();
  input.systemPromptOptions.forceSystemPrompt = "Custom override.";
  inject(input);
  const once = input.systemPromptOptions.forceSystemPrompt;
  inject(input);
  assert.equal(input.systemPromptOptions.forceSystemPrompt, once);
  assert.ok(once.startsWith("Custom override."));
  assert.equal(once.split(policy).length - 1, 1);
});

test("manifest exposes only the intended extension and skill", () => {
  const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url)));
  assert.deepEqual(pkg.pi, { extensions: ["./extensions/index.ts"], skills: ["./skills/reply-style"] });
  assert.equal(pkg.dependencies, undefined);
  const skill = readFileSync(new URL("../skills/reply-style/SKILL.md", import.meta.url), "utf8");
  assert.match(skill, /name: reply-style/);
  assert.match(skill, /disable-model-invocation: true/);
  assert.match(skill, /\[rules.md\]\(rules.md\)/);
});

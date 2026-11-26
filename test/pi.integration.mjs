// Opt-in: point PI_AGENT_ROOT at the installed pi-coding-agent package.
// Uses Pi's real extension loader and prompt renderer; no model, auth, or network.
import assert from "node:assert/strict";
import { pathToFileURL, fileURLToPath } from "node:url";
import { join } from "node:path";
import test from "node:test";
import { policy } from "../extensions/index.ts";

test("installed Pi loads and renders one stable reply-style section", {
  skip: !process.env.PI_AGENT_ROOT && "Set PI_AGENT_ROOT to the installed Pi package.",
}, async () => {
  const root = process.env.PI_AGENT_ROOT;
  const load = (path) => import(pathToFileURL(join(root, path)).href);
  const { loadExtensions } = await load("dist/core/extensions/loader.js");
  const { normalizeBuildSystemPromptOptions, buildSystemPrompt, buildSystemPromptSections,
    diffSystemPromptSections } = await load("dist/core/system-prompt.js");
  const cwd = fileURLToPath(new URL("..", import.meta.url));
  const result = await loadExtensions([join(cwd, "extensions/index.ts")], cwd);
  assert.deepEqual(result.errors, []);
  assert.equal(result.extensions.length, 1);
  const handlers = result.extensions[0].handlers.get("before_agent_start");
  assert.equal(handlers.length, 1);
  const inject = handlers[0];

  for (const customPrompt of [undefined, "A custom system prompt."]) {
    for (const messageType of ["user", "custom"]) {
      const options = normalizeBuildSystemPromptOptions({ cwd, customPrompt, sections: { other: "Keep." } });
      const event = { type: "before_agent_start", messageType, systemPromptOptions: options };
      await inject(event, {});
      const first = buildSystemPrompt(options);
      assert.equal(first.split(policy).length - 1, 1);
      assert.ok(first.includes("<reply_style>"));
      assert.ok(first.includes("<other>"));
      const sections = buildSystemPromptSections(options);
      await inject(event, {});
      assert.equal(buildSystemPrompt(options), first);
      assert.equal(diffSystemPromptSections(sections, buildSystemPromptSections(options)), undefined);
    }
  }
  const forced = normalizeBuildSystemPromptOptions({ cwd, forceSystemPrompt: "Opaque override." });
  await inject({ systemPromptOptions: forced }, {});
  assert.equal(buildSystemPrompt(forced).split(policy).length - 1, 1);
});

# Pi reply style

## TL;DR

A Pi extension applies compact, self-contained, evidence-aware reply rules automatically. It uses a stable **system-prompt section**, not a suffix copied into every user message. This avoids repeated chat-history copies but cannot guarantee model compliance. **Global activation requires the explicit install command below.**

## Short version

- One policy: [`skills/reply-style/rules.md`](skills/reply-style/rules.md).
- Automatic extension: [`extensions/index.ts`](extensions/index.ts).
- Portable, manual skill: [`skills/reply-style/SKILL.md`](skills/reply-style/SKILL.md).
- No runtime dependencies, network requests, model calls, response rewriting, or background processes.
- Requires Pi 1.3.x's structured prompt-section API and Node.js 22.19 or later. Tested against Pi 1.3.0.

## What it asks the model to do

Give the shortest complete answer in simple technical English. Include enough context for a reader who missed earlier messages. Do not assume unstated expertise or agreement. Identify material facts, inferences, assumptions, and unknowns, with specific evidence and clear limits. Preserve technical identifiers and necessary caveats.

The rules use ASD-STE100 principles; they are not the standard's controlled vocabulary and do not claim compliance.

## Try without installing

From any working directory:

```sh
pi -e ~/src/pi-reply-style
```

This loads the local package for that invocation. It does not add the package to global settings. It otherwise uses your normal Pi configuration.

For the manual skill alone:

```sh
pi --skill ~/src/pi-reply-style/skills/reply-style
```

Then enter `/skill:reply-style`. The skill disables automatic model invocation so the model need not read it redundantly when the extension already provides the rules.

## Enable for normal Pi sessions

After reviewing the source and approving a global configuration change:

```sh
pi install ~/src/pi-reply-style
```

This local-path install registers the package in `~/.pi/agent/settings.json`; Pi loads it from this checkout without copying it. Keep the checkout at this path. Restart Pi or use `/reload` in each session you want to update. Do not reload unrelated sessions automatically.

To remove the global package declaration:

```sh
pi remove ~/src/pi-reply-style
```

Reload or restart affected sessions afterward. Earlier session messages may still contain instructions from when the extension was active; use a new session for a clean test without them. No global changes are made by the tests.

## Why a prompt section, not a tool or repeated suffix?

A model-called tool depends on the model remembering to call it. The extension instead registers `before_agent_start`, including runs started by custom messages. It assigns one named `reply_style` section on every run. Assignment replaces that section rather than adding a new transcript message. Existing user input and other sections are preserved.

Tool steps in a run reuse the prompt. A later run gets the section again, including when its starting context has been reset. Pi's renderer reports no section delta when the section is unchanged. We test that property; we do not claim a measured billing reduction or provider cache hit.

An earlier extension's opaque `forceSystemPrompt` override bypasses sections, so this extension appends its block to that override once. A later extension can still replace the prompt or delete the section. Disabling extensions also disables automatic injection. This is not a security boundary.

## Token budget

The current trimmed policy has **1,534 characters**. At characters divided by four, that is **about 384 tokens**, not a tokenizer measurement. The section wrapper and skill listing add some overhead. Actual tokens and billing depend on the model and provider.

The extension rejects policies over **1,800 characters** at load time. Pi reports extension-load errors; this is a size guard, not a promise that Pi will stop rather than run without the extension. Check load diagnostics after edits. The tests catch budget violations too.

The file is read once when the extension loads. Edit `rules.md`, run the tests, then reload the extension. Do not paste another copy into `AGENTS.md` or a prompt template.

## Verification

No dependency installation is required:

```sh
cd ~/src/pi-reply-style
npm test
npm run policy:size
```

The unit tests cover policy size, shared source, user/custom runs, unchanged input and other sections, repeated injection, fresh context, opaque overrides, and manifest/skill wiring.

An optional integration test uses an already-installed Pi package's real extension loader and prompt renderer:

```sh
PI_AGENT_ROOT=/absolute/path/to/node_modules/@earendil-works/pi-coding-agent npm run test:pi
```

It checks extension loading, default/custom/forced prompt rendering, and unchanged section diffs. Without `PI_AGENT_ROOT`, the integration test explicitly skips. It makes no model or network calls and does not read credentials.

## What is NOT done

- Automatic global configuration changes or dependency installation. Installation is an explicit user action.
- Package-registry publication or selection of a reuse license.
- Live model evaluation of reply quality or compliance.
- End-to-end CLI, RPC, steering, resume, or compaction tests. Fresh-context unit tests do not establish those lifecycle guarantees.
- Compatibility checks against other globally installed extensions or future Pi versions.
- Exact tokenizer counts, cost measurements, or automatic output validation/rewrite loops.

Instruction injection is deterministic while the extension is loaded and no later override removes it. Reply quality remains a model behavior, not an enforced output contract.

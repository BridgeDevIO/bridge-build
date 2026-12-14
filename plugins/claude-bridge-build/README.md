# BridgeBuild

Execute portable markdown **Build Plans** (`AGENTS.md` + `00_start_here.md`..`06_research.md`, or legacy `00_index.md`..`07_scope.md`) with Claude Code to build a verified local alpha without context rot or scope drift.

## Install

```bash
/plugin install bridge-build --marketplace BridgeDevIO/bridge-build
```

## What's Included

- **`bridge-build` skill** (`skills/bridge-build/SKILL.md`): Disciplined Preflight → Single Bounded Ask → `TASKS.md` Breakdown → Scoped Build Loop → Fresh-Eyes Verification Gate → Clean Alpha Handoff.
- **Bundled zero-dependency validator** (`skills/bridge-build/scripts/validate-plan.mjs`): Validates required plan files, review checks (`1. ...` or `### Check N`), open decisions & declared defaults, `[NEEDS CLARIFICATION]` markers, and cross-file localhost port parity using Node.js 20+ built-ins only.

## Privacy & Local Execution

BridgeBuild runs completely locally with zero external network calls, zero remote MCP servers, and zero telemetry. Learn more at [bridgedev.io](https://bridgedev.io) or report issues at [github.com/BridgeDevIO/bridge-build/issues](https://github.com/BridgeDevIO/bridge-build/issues).

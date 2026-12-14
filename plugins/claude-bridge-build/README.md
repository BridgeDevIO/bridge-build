# BridgeBuild

Execute portable markdown **Build Plans** (`AGENTS.md` + `00_start_here.md`..`06_research.md`, or legacy `00_index.md`..`07_scope.md`) with Claude Code to build a verified local alpha without context rot or scope drift.

## Install

```bash
/plugin install bridge-build --marketplace BridgeDevIO/bridge-build
```

## What's Included

- **`bridge-build` skill** (`skills/bridge-build/SKILL.md`): Disciplined Preflight → Single Bounded Ask → `TASKS.md` Breakdown → Scoped Build Loop → Fresh-Eyes Verification Gate → Clean Alpha Handoff.
- **Optional CLI validator:** For automated CI or CLI Build Plan validation, run the zero-dependency Node.js validator from the open-source repository at [github.com/BridgeDevIO/bridge-build](https://github.com/BridgeDevIO/bridge-build).

## Privacy & Local Execution

BridgeBuild runs completely locally with zero external network calls, zero remote MCP servers, and zero telemetry. Learn more at [bridgedev.io](https://bridgedev.io) or report issues at [github.com/BridgeDevIO/bridge-build/issues](https://github.com/BridgeDevIO/bridge-build/issues).

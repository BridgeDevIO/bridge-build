# BridgeBuild

Execute portable markdown **Ventures / Build Plans** (`AGENTS.md` + `00_start_here.md`..`06_research.md`, or legacy `00_index.md`..`07_scope.md`), pull published Ventures directly from **Bridge** via Remote MCP, or synthesize one from any project summary document (`PRD.md`, `SPEC.md`, `README.md`) to build a verified local alpha without context rot or scope drift.

## Install

```bash
/plugin install bridge-build --marketplace BridgeDevIO/bridge-build
```

## What's Included

- **`bridge-build` skill** (`skills/bridge-build/SKILL.md`): Disciplined Phase 0 Preflight (offline-first, with optional Bridge Remote MCP pull) → Single Bounded Ask → `TASKS.md` Breakdown → Scoped Build Loop → Fresh-Eyes Verification Gate → Clean Alpha Handoff.
- **Bridge Remote MCP (`https://mcp.bridgedev.io/mcp`, optional):** Read-only OAuth 2.1 + PKCE remote MCP server with three tools (`list_spaces`, `list_ventures`, `get_venture_files`) — zero CLI and zero local scripts.
- **Optional CLI validator:** For automated CI or CLI Build Plan validation, run the zero-dependency Node.js validator from [github.com/BridgeDevIO/bridge-build](https://github.com/BridgeDevIO/bridge-build).

## Step-by-Step Quick Start (Pull a Venture from Bridge)

1. Open an empty workspace in Claude Code and prompt:
   > *"Pull my latest Venture from Bridge and build the alpha."*
2. When prompted, complete the one-time **Sign in with Bridge** browser consent at `https://bridgedev.io/oauth/bridge-mcp` (`ventures:read` read-only scope).
3. Pick the published Venture you want from the list. BridgeBuild writes `AGENTS.md` and `00_start_here.md`..`06_research.md` into your workspace.
4. Reply to any blocking `05_open_questions.md` decisions (or reply `defaults`) and let BridgeBuild scaffold, build, and verify the alpha.
5. Revoke access anytime in the **Bridge app → Settings → Connected apps**.

*(Already have local Venture files or a `PRD.md`? Skip sign-in — BridgeBuild runs 100% locally whenever local files are present.)*

## Privacy & Security

- **Offline-first:** Zero network calls when working on local Venture or summary files.
- **Scoped & revocable:** Remote MCP uses OAuth 2.1 + PKCE (`S256`) with strictly read-only `ventures:read` tokens. Your Bridge password and Firebase token are never shared with any coding agent.
- **Zero local scripts & zero telemetry.** Learn more at [bridgedev.io/docs/bridge-build](https://bridgedev.io/docs/bridge-build) or report issues at [github.com/BridgeDevIO/bridge-build/issues](https://github.com/BridgeDevIO/bridge-build/issues).

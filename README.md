# BridgeBuild

A portable, cross-tool skill and plugin for AI coding agents (**Claude Code**, **Antigravity**, **Codex**, and **Cursor**) that turns a markdown **Build Plan** into a verified local alpha — without context rot or scope drift.

Build Plans are short, structured markdown spec sets (~3,000–4,500 tokens total) you can write by hand using [`templates/`](templates/) or generate from mobile notes with [Bridge](https://bridgedev.io).

---

## Why BridgeBuild?

Handing a coding agent a vague prompt or a sprawling 40-page doc usually leads to the same failure modes: unapproved packages, half-wired UI buttons, silent assumptions, and claiming "done" without running end-to-end checks.

BridgeBuild gives your coding agent a strict, four-phase execution contract backed by a fixed 7-file Build Plan layout:

1. **Preflight & Validate** — Reads the entire plan before writing a line of code and checks required files and markers with [`scripts/validate-plan.mjs`](scripts/validate-plan.mjs).
2. **Ask (Once, Bounded)** — Surfaces blocking choices from `05_open_questions.md` in one numbered batch and applies declared defaults for anything left unanswered.
3. **Scoped Build Loop** — Maintains `TASKS.md`, enforces exact language/package/scope boundaries from `03_constraints.md`, and wires declared stand-ins + sample data from `02_end_point.md`.
4. **Verification Gate** — Refuses to claim "done" until **every** numbered check in `04_review_checks.md` passes, resets verification-mutated local data for a clean cold start, and outputs an Alpha Handoff report (including server status and `Post-Alpha Ideas (Deferred)`).

---

## The Build Plan File Set

Drop these files at your project root (see [`templates/`](templates/) for blank starters and [`examples/reading-list-alpha/`](examples/reading-list-alpha/) for a complete worked example):

| File | Purpose |
|---|---|
| `AGENTS.md` | Cross-tool root overlay pointing any coding agent at `00_start_here.md` |
| `00_start_here.md` | Entry point defining the Ask → Build → Verify session workflow |
| `01_starting_point.md` | The idea, target user, and what exists today |
| `02_end_point.md` | Core alpha feature, screens, interface/API contract, product rules with worked examples, stand-ins, and sample data |
| `03_constraints.md` | Language, pinned package versions, local-only limits, and explicit out-of-scope boundaries |
| `04_review_checks.md` | Numbered runnable commands and click-throughs that define "done" |
| `05_open_questions.md` | Blocking open decisions (with defaults) plus non-blocking `Post-Alpha Ideas (Deferred)` |
| `06_research.md` | Rationale for the chosen language and packages |

*(Pre-v0.14 Bridge Build Plans using `00_index.md`..`07_scope.md` are also supported automatically.)*

---

## Install & Use

### Antigravity
Clone this repo into your local plugins directory (or copy `skills/bridge-build` into `.agents/skills/bridge-build`):
```bash
git clone https://github.com/hyunki-bridge/bridge-build.git ~/.gemini/config/plugins/bridge-build
```
Then enable **BridgeBuild** in **Customizations → Plugins**.

### Claude Code
Clone or point Claude Code at this plugin repository:
```bash
git clone https://github.com/hyunki-bridge/bridge-build.git ~/.claude/plugins/bridge-build
```
Or copy `skills/bridge-build/SKILL.md` into your project's `.claude/skills/bridge-build/SKILL.md`.

### OpenAI Codex (or any `AGENTS.md` agent)
Copy `skills/bridge-build/` into `.agents/skills/bridge-build/` (global or per-repo), and ensure your project root contains the Build Plan's `AGENTS.md`.

### Cursor
Copy `.cursor/rules/bridge-build.mdc` into your project's `.cursor/rules/` directory.

---

## Validate Any Build Plan (Zero Dependencies)

Requires Node.js 20+ (no `npm install` needed):

```bash
# Validate the included worked example
node scripts/validate-plan.mjs examples/reading-list-alpha

# Validate your own Build Plan folder (JSON output supported with --json)
node scripts/validate-plan.mjs /path/to/your-project --json
```

Run the built-in test suite:

```bash
node --test
```

---

## Repository Layout

```text
bridge-build/
├── plugin.json                     # Antigravity plugin manifest
├── .claude-plugin/plugin.json      # Claude Code plugin manifest
├── .cursor/rules/bridge-build.mdc  # Cursor rule
├── skills/bridge-build/SKILL.md    # Core cross-tool execution skill
├── scripts/validate-plan.mjs       # Zero-dependency Build Plan validator CLI
├── templates/                      # Blank open-spec Build Plan templates
├── examples/reading-list-alpha/    # Complete worked example Build Plan
└── tests/validate-plan.test.mjs    # Node built-in test suite
```

---

## Origin & License

The open Build Plan format and BridgeBuild skill are MIT-licensed so any developer or agent tool can adopt and adapt them freely.

If you want to capture rough ideas on your phone and generate a researched Build Plan automatically, check out **[Bridge](https://bridgedev.io)**.

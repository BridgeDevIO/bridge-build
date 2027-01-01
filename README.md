# BridgeBuild

A portable, cross-tool skill and plugin for AI coding agents (**Claude Code**, **Antigravity**, **Codex**, and **Cursor**) that turns a markdown **Venture / Build Plan** — **or any arbitrary project summary document** (`PRD.md`, `SPEC.md`, `PROJECT_SUMMARY.md`, `README.md`, or rough notes) — into a verified local alpha (Python, Rust, or TypeScript/Node + Vite) or non-app workflow deliverable without context rot or scope drift.

Ventures (formerly Build Plans) are short, structured markdown spec sets (~3,000–4,500 tokens total) you can synthesize automatically from any project summary via BridgeBuild's **Phase 0.5 Summary Intake**, write by hand using [`templates/`](templates/), or generate from mobile notes with [Bridge](https://bridgedev.io).

---

## Quick Install

### One-Line Cross-Tool Install (`skills.sh`)
Works across **Claude Code**, **Antigravity**, **Codex**, **Cursor**, **Windsurf**, and other Agent Skills-compatible tools (includes the bundled zero-dependency validator):
```bash
npx skills add BridgeDevIO/bridge-build
```

### Claude Code (Native Plugin Marketplace)
One-step install (Claude Code 2.1.275+):
```bash
/plugin install bridge-build --marketplace BridgeDevIO/bridge-build
```
Or two-step on earlier versions:
```bash
/plugin marketplace add BridgeDevIO/bridge-build
/plugin install bridge-build@bridge-build
```

### Antigravity
Install via `npx skills add BridgeDevIO/bridge-build`, or clone the full plugin into your local plugins directory and enable **BridgeBuild** in **Customizations → Plugins**:
```bash
git clone https://github.com/BridgeDevIO/bridge-build.git ~/.gemini/config/plugins/bridge-build
```

### OpenAI Codex (or any `AGENTS.md` agent)
Run `npx skills add BridgeDevIO/bridge-build` (or copy `skills/bridge-build/` into `.agents/skills/bridge-build/`), and ensure your project root contains the Build Plan's `AGENTS.md`.

### Cursor
Run `npx skills add BridgeDevIO/bridge-build`, or copy [`.cursor/rules/bridge-build.mdc`](.cursor/rules/bridge-build.mdc) into your project's `.cursor/rules/` directory.

---

## Step-by-Step: Pull a Venture from Bridge (Remote MCP — Optional)

BridgeBuild includes an **optional** read-only Remote MCP server (`https://mcp.bridgedev.io/mcp`) using standard **OAuth 2.1 + PKCE** — **zero CLI and zero local scripts**. Local Venture files and project summaries still run 100% offline with no sign-in required.

### Sample Walkthrough (Claude Code, Antigravity, Cursor, or OpenAI Codex)
1. **Install BridgeBuild** using one of the commands above (the plugin manifest auto-registers the `bridge` Remote MCP server at `https://mcp.bridgedev.io/mcp`).
2. **Open an empty folder** (or an existing repository) in your coding agent and send a prompt:
   > *"Pull my latest Venture from Bridge and build the alpha."*
3. **Sign in once (browser OAuth 2.1 + PKCE):**
   - Your coding agent opens `https://bridgedev.io/oauth/bridge-mcp` in your browser.
   - Sign in with your existing **Bridge** account and click **Approve access** (`ventures:read` — strictly read-only).
   - Your browser redirects back to your IDE/agent automatically. Your Bridge password and Firebase token are never shared with the agent.
4. **Pick your Venture:**
   - The agent calls `list_spaces` and `list_ventures`, lists your published Ventures, and asks which one to pull.
   - Once you pick one, the agent calls `get_venture_files` to write `AGENTS.md` + `00_start_here.md`..`06_research.md` into your workspace.
5. **Answer Open Decisions once & build:**
   - BridgeBuild validates the Venture, surfaces any blocking `05_open_questions.md` decisions in a single numbered batch (or type `defaults`), builds the alpha against `03_constraints.md`, and verifies every check in `04_review_checks.md`.
6. **Manage or revoke access anytime:**
   - In the **Bridge app → Settings → Connected apps**, view every connected coding agent (with last-used timestamp) and tap **Revoke** to invalidate its token immediately.

---

## Why BridgeBuild?

Handing a coding agent a vague prompt or a sprawling 40-page doc usually leads to the same failure modes: unapproved packages, half-wired UI buttons, silent assumptions, and claiming "done" without running end-to-end checks.

BridgeBuild gives your coding agent a strict execution contract backed by a fixed 7-file Build Plan layout (and compiles arbitrary project summaries into that layout first):

1. **Preflight & Summary Intake (Phase 0 / 0.5)** — Detects `v0.14+` Build Plans, legacy pre-v0.14 plans, or arbitrary project summary documents (`PRD.md`, `SPEC.md`, `PROJECT_SUMMARY.md`, `README.md`) via [`skills/bridge-build/scripts/validate-plan.mjs`](skills/bridge-build/scripts/validate-plan.mjs). For raw summaries, audits 6 Alpha Essentials + ambiguity signals and synthesizes a strict-validated `v0.14+` Build Plan into `./` (greenfield) or `./.bridge-plan/` (existing repos) without overwriting existing files.
2. **Ask (Once, Bounded)** — Surfaces blocking choices from `05_open_questions.md` in one numbered batch and applies declared defaults only to `Open Decisions` (keeping `Post-Alpha Ideas (Deferred)` out of alpha unless explicitly opted in).
3. **Scoped Build Loop** — Maintains `TASKS.md`, enforces exact language/package/scope boundaries from `03_constraints.md`, and wires declared stand-ins + sample data from `02_end_point.md`.
4. **Verification Gate & Clean Handoff** — Runs every check in `04_review_checks.md` (preserving `02_end_point.md` invariants if a check contains a spec contradiction), resets verification-mutated local data for a clean cold start, and outputs an Alpha Handoff report.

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
| `04_review_checks.md` | Numbered or heading-style (`### Check N`) runnable commands and click-throughs that define "done" |
| `05_open_questions.md` | Blocking open decisions (with defaults) plus non-blocking `Post-Alpha Ideas (Deferred)` |
| `06_research.md` | Rationale for the chosen language and packages |

*(Supports Bridge v0.18+ heading-style plans, open v0.14+ numbered plans, pre-v0.14 legacy `00_index.md`..`07_scope.md` plans, and arbitrary project summary documents automatically.)*

---

## Validate Any Build Plan or Project Summary (Zero Dependencies)

Requires Node.js 20+ (no `npm install` needed):

```bash
# Validate the included worked example (strict mode)
npm run validate:example

# Validate your own Build Plan folder OR audit an arbitrary project summary doc (JSON supported with --json)
node scripts/validate-plan.mjs /path/to/your-project --json
node scripts/validate-plan.mjs /path/to/PRD.md --json
```

Run the built-in test suite:

```bash
npm test
```

---

## Repository Layout

```text
bridge-build/
├── plugin.json                                   # Antigravity plugin manifest
├── .claude-plugin/
│   ├── plugin.json                               # Claude Code plugin manifest
│   ├── marketplace.json                          # Claude Code self-hosted marketplace manifest
│   └── icon.png                                  # Official Bridge 1024x1024 plugin icon
├── .codex-plugin/plugin.json                     # OpenAI Codex plugin manifest
├── .cursor/rules/bridge-build.mdc                # Cursor rule
├── .github/
│   ├── workflows/ci.yml                          # Node 20/22 CI (tests + strict example check)
│   └── ISSUE_TEMPLATE/                           # Friction Log, Bug Report, Spec Suggestion forms
├── skills/bridge-build/
│   ├── SKILL.md                                  # Core cross-tool execution skill
│   └── scripts/validate-plan.mjs                 # Canonical zero-dependency validator (bundled for skills.sh)
├── scripts/validate-plan.mjs                     # Repo-root CLI wrapper around the canonical validator
├── templates/                                    # Blank open-spec Build Plan templates
├── examples/reading-list-alpha/                  # Complete worked example Build Plan
└── tests/validate-plan.test.mjs                  # Node built-in test suite
```

---

## Maintenance & Contributions

BridgeBuild is maintained alongside the [Bridge](https://bridgedev.io) product suite as an open, MIT-licensed execution standard.

- **Cadence:** Changes are batched into tagged SemVer releases driven by real-world runs, monthly stress-test maintenance cycles, and Build Plan spec updates.
- **Feedback & PRs:** Bug reports, Build Plan run friction logs, and focused PRs are welcome via GitHub Issues (see [CONTRIBUTING.md](CONTRIBUTING.md)). Please note this is a lean, product-backed repo with no guaranteed response SLA.

---

## Origin & License

The open Build Plan format and BridgeBuild skill are MIT-licensed so any developer or agent tool can adopt and adapt them freely.

If you want to capture rough ideas on your phone and generate a researched Build Plan automatically, check out **[Bridge](https://bridgedev.io)**.

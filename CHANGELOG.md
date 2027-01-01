# Changelog

All notable changes to BridgeBuild are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.5.0] - 2026-12-31

### Added
- **Bridge Remote MCP v1 — Sign In & Pull Ventures (Epic M4):**
  - Wired optional read-only Remote HTTP MCP server (`https://mcp.bridgedev.io/mcp`, OAuth 2.1 + PKCE `S256`, `ventures:read` scope) across all plugin manifests (`plugin.json`, `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`, `.codex-plugin/plugin.json`, `plugins/claude-bridge-build/.claude-plugin/plugin.json`) plus `.mcp.json` and `plugins/claude-bridge-build/.mcp.json` — with zero local scripts and zero runtime dependencies.
  - Updated `skills/bridge-build/SKILL.md` (and byte-identical `plugins/claude-bridge-build/skills/bridge-build/SKILL.md`) and `.cursor/rules/bridge-build.mdc` Phase 0 to preserve offline-first local intake while supporting direct Venture pulls via `list_spaces`, `list_ventures`, and `get_venture_files`.
  - Added step-by-step sample instructions for pulling a Venture from Bridge in `README.md` and `plugins/claude-bridge-build/README.md`.

## [0.4.1] - 2026-12-20

### Added
- **Strict TypeScript & Check-Runner Guardrails (`SKILL.md`, `.cursor/rules/bridge-build.mdc`, `validate-plan.mjs`):**
  - Added Phase 3 convention for strict TypeScript plans that omit `@types/react`, `@types/react-dom`, or `@types/node`: create minimal local ambient `.d.ts` declarations (e.g., `src/env.d.ts`) instead of installing unlisted packages, logged once under `ambient-ts-types`.
  - Added Phase 3 fallback for unpinned `npx ts-node` commands in `04_review_checks.md` using Node 26 native TypeScript execution (`node --input-type=module -e ...`).
  - Added Phase 3 guidance to set `noValidate` on `<form>` (and `type="text"` where needed) when checks test invalid date or numeric input strings so native browser validation tooltips do not block app validation.
  - Added Phase 4 guidance clarifying fresh seed state vs. cumulative state across sequential click-through checks, and standardized `BUILD_REPORT.json` spec-contradiction reporting (`status: "PASS" | "FAIL"` plus optional `literalStatus` and `ruleVerified` fields).
  - Added soft validator warnings + structured JSON fields (`missingTypePackages`, `unpinnedCheckRunners`) in `validate-plan.mjs` for omitted `@types/*` packages in strict TS plans and unpinned `ts-node` invocations in `04_review_checks.md`.

## [0.4.0] - 2026-12-20

### Added
- **Venture Terminology & Expanded Deliverable Support (BAS-318, PR #43):** Aligned `SKILL.md` and `.cursor/rules/bridge-build.mdc` with Bridge's **Venture** (formerly Build Plan) terminology and added first-class guidance for **TypeScript/Node + Vite** alphas (including Node 26 native `.ts` / `stripTypeScriptTypes` zero-build mode) and **non-app workflow Ventures** (agent skills, scripts, and existing-repo patches with non-destructive `--dry-run` defaults).
- **Expanded Validator Guardrails (`validate-plan.mjs`):**
  - Checks localhost port parity across all three files (`02_end_point.md`, `03_constraints.md`, and `04_review_checks.md`).
  - Warns when TypeScript/Vite/React plans omit required toolchain/peer packages (`typescript`, `vite`, `react`, `react-dom`) from `## Packages` without documenting native zero-build mode.
  - Ignores benign HTML `<br>` tags when scanning for unfilled template placeholders.
- **Windows PowerShell UTF-8 BOM Hazard Rule:** Documented avoiding PowerShell 5.1 `Set-Content -Encoding UTF8` BOM corruption on JSON and TypeScript files.

## [0.3.0] - 2026-12-16

### Added
- **Arbitrary Project Summary Document Support (M3):** BridgeBuild now accepts any standalone project summary document (`PRD.md`, `SPEC.md`, `PROJECT_SUMMARY.md`, `README.md`, or non-plan docs folder) as input in addition to 7-file `v0.14+` and legacy `pre-v0.14` Build Plans.
- **Validator Summary Mode (`validate-plan.mjs`):** Accepts single files or non-plan directories (`format: "summary"`), recommends `./` (greenfield) vs `./.bridge-plan/` (existing repos), audits coverage of 6 Alpha Essentials, and scans inline ambiguity/open-choice/deferred-candidate signals while ignoring markdown section headings.
- **Phase 0.5 (Summary Intake & Build Plan Synthesis)** in `skills/bridge-build/SKILL.md`, `plugins/claude-bridge-build/skills/bridge-build/SKILL.md`, and `.cursor/rules/bridge-build.mdc`: preserves explicit user decisions verbatim, quarantines v2/nice-to-have scope creep into `Post-Alpha Ideas (Deferred)`, routes real ambiguities to `Open Decisions` with explicit defaults, and self-validates strictly before Phase 1.
- **Summary Regression Corpus & Tier 1 Stress Test:** Added `sum1-sparse-brief`, `sum2-bloated-prd`, and `sum3-technical-rfc` to `evals/fixtures/summaries/` (9/9 eval corpus passing; Tier 1 end-to-end stress test passed 3/3 strict plans, 3,570 avg tokens, 23/23 Pass 1 live checks, 0 scope violations, 3/3 clean cold starts).
- **Monthly Maintenance Harness (M2):** Added Tier 2 regression corpus (`evals/fixtures/`), `metrics/history.jsonl`, `scripts/eval-corpus.mjs` (visual SVG HTML reports with Copy Findings button), `docs/monthly-maintenance-routine.md`, and `docs/bridge-dev-handoff-template.md`.

## [0.2.2] - 2026-12-13

### Added
- Clean Claude-only plugin bundle at `plugins/claude-bridge-build/` (`.claude-plugin/plugin.json` with `displayName`, verified `bridgedev.io/legal/privacy`, `bridgedev.io/legal/terms`, `supportUrl`, `documentationUrl`, icon, and synced skill/validator) for Anthropic's official Plugin Directory without non-Claude repo-root files.
- Parity test enforcing byte-identical sync between `skills/bridge-build/` and `plugins/claude-bridge-build/skills/bridge-build/`.
- `requires_local_executor: true` in `.codex-plugin/plugin.json` for OpenAI Codex desktop/local plugin submission.

### Changed
- Pointed `.claude-plugin/marketplace.json` `source` to `./plugins/claude-bridge-build`.

## [0.2.1] - 2026-12-13

### Changed
- Transferred canonical repository ownership to `BridgeDevIO/bridge-build` and updated all manifests, install commands, and documentation links.
- Added `"logo": ".claude-plugin/icon.png"` to Antigravity `plugin.json`.

### Added
- `.codex-plugin/plugin.json` manifest (Agent Plugins 1.0 schema with `extensions.com.openai`) for OpenAI Codex plugin directory readiness.

## [0.2.0] - 2026-12-13

### Added
- Official Bridge plugin icon (`.claude-plugin/icon.png`, 1024×1024 PNG) for Claude Code plugin directory readiness.
- Self-contained validator bundled at `skills/bridge-build/scripts/validate-plan.mjs` so standalone `npx skills add hyunki-bridge/bridge-build` installs work without external repository files.
- Support in `validate-plan.mjs` for Bridge v0.18+ heading-style checks (`### Check N`) and open decisions (`### Question N`), missing-`Default` ambiguity warnings, and cross-file `localhost:<port>` mismatch warnings between `03_constraints.md` and `04_review_checks.md`.
- Manifest SemVer parity test across `package.json`, `plugin.json`, `.claude-plugin/plugin.json`, and `.claude-plugin/marketplace.json`.
- `.claude-plugin/marketplace.json` for 1-line Claude Code marketplace installs (`/plugin install bridge-build --marketplace hyunki-bridge/bridge-build`).
- GitHub Actions CI workflow (`.github/workflows/ci.yml`) testing Node 20 & 22.
- `CONTRIBUTING.md` and structured GitHub Issue templates (Run Friction Log, Bug Report, Spec Suggestion).

### Changed
- Tightened `skills/bridge-build/SKILL.md` and `.cursor/rules/bridge-build.mdc` with preflight cross-file consistency checks, deferred-suggestions precedence over `00_start_here.md`, Windows/`.venv` shell adaptation guidance, and a Phase 4 spec-contradiction integrity rule.
- Updated `README.md` with 1-line `npx skills add` and Claude Code marketplace install commands plus solo-maintainer policy.

### Fixed
- Accurate `strictPassed` reporting in `validate-plan.mjs --json` output even when `--strict` is not passed.

## [0.1.0] - 2026-12-12

### Added
- Initial cross-tool BridgeBuild skill (`skills/bridge-build/SKILL.md`), Antigravity manifest (`plugin.json`), Claude Code manifest (`.claude-plugin/plugin.json`), and Cursor rule (`.cursor/rules/bridge-build.mdc`).
- Zero-dependency Build Plan validator (`scripts/validate-plan.mjs`) supporting v0.14+ and legacy pre-v0.14 plan layouts.
- Blank open-spec Build Plan templates (`templates/`), complete worked example (`examples/reading-list-alpha/`), and Node built-in test suite (`tests/validate-plan.test.mjs`).

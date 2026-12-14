# Changelog

All notable changes to BridgeBuild are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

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

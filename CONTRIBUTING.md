# Contributing to BridgeBuild

Thank you for helping keep BridgeBuild sharp and reliable across AI coding agents.

## Scope & Maintenance Posture

BridgeBuild is maintained alongside [Bridge](https://bridgedev.io) as a lean, zero-dependency open spec and execution skill. Updates are batched into tagged releases driven by real-world runs and periodic maintenance cycles — there is no guaranteed response SLA, so focused, well-evidenced issues and PRs are the fastest way to get a change merged.

## Principles for Changes

1. **Keep `SKILL.md` concise:** Adding long prose degrades agent adherence. Prefer tightening wording or removing ambiguity over appending extra rules.
2. **Zero runtime dependencies:** `skills/bridge-build/scripts/validate-plan.mjs` must remain pure Node.js 20+ standard library with no `npm install` step.
3. **Preserve single source of truth:** Keep the canonical validator in `skills/bridge-build/scripts/validate-plan.mjs` (root `scripts/validate-plan.mjs` is a thin wrapper) and keep `SKILL.md` and `.cursor/rules/bridge-build.mdc` aligned.
4. **Keep manifests in sync:** Any version bump must update `package.json`, `plugin.json`, `.claude-plugin/plugin.json`, and `.claude-plugin/marketplace.json` together.
5. **Backward compatibility:** Do not break pre-v0.14 legacy plans, v0.14+ numbered plans, or Bridge v0.18+ heading-style plans.

## Local Verification (Required Before Opening a PR)

```bash
npm test
npm run validate:example
```

If you changed `.claude-plugin/` manifests and have Claude Code installed, also run:

```bash
claude plugin validate .
```

## Reporting Run Friction

If an agent drifted off-scope, skipped a check, or tripped over a Build Plan ambiguity during a real run, open a **Run Friction Log** issue with the agent tool, validator JSON output, and the exact phase where it failed. Friction logs are triaged into our monthly regression suite.

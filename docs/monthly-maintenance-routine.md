# BridgeBuild Monthly Maintenance & Stress-Test Routine

This runbook governs the recurring monthly maintenance cycle for **`BridgeDevIO/bridge-build`**. It serves **three simultaneous goals**:

1. Keep `BridgeBuild` sharp, concise, and bug-free across **Claude Code**, **Antigravity**, **OpenAI Codex**, and **Cursor**.
2. Continuously verify planning-stage ambiguity resolution and implementation discipline using a **quantifiable 8-metric scorecard**.
3. Produce an actionable **Bridge Dev Handoff Report** summarizing Build Plan spec defects and workflow suggestions for the Bridge app (`io.bridgedev.bridge`).

---

## 1. Tier Selection Policy (Tier 2 Default vs. Tier 1 Escalation)

| Tier | When to Run | What It Executes |
|---|---|---|
| **Tier 2 (Default — Monthly Routine)** | Every scheduled monthly maintenance cycle | Deterministic regression corpus (`evals/fixtures/captured/` + `evals/fixtures/mocks/`) via `npm run eval:corpus`, targeted mock Build Plans reproducing newly reported issues, and isolated end-to-end `BridgeBuild` execution on affected fixtures. Fast, zero emulator flakiness. |
| **Tier 1 (One-Off New Feature Gate)** | Only when adding a **major new capability** to `BridgeBuild` (for example, the planned post-release feature allowing `BridgeBuild` to accept **any arbitrary project summary document** as input rather than only a 7-file Bridge Build Plan) or when Bridge ships a major Build Plan format revision | Full live Android emulator run driving the Bridge app (notes → constellations → 3 diverse Build Plans) + end-to-end `BridgeBuild` execution across all newly generated plans, archiving sanitized outputs back into Tier 2. |

---

## 2. Step 1 — Monthly Intake Checklist

Before changing any file, collect signals from all five sources and convert valid items into concrete, testable improvement tasks:

1. **GitHub Issues & Friction Logs (`BridgeDevIO/bridge-build`):**
   - Inspect open `[Friction]`, `[Bug]`, and `[Spec]` issues since the last cycle.
   - Deduplicate and classify every item as **`BridgeBuild`** (skill/validator/manifest/docs) vs. **`Bridge App`** (upstream plan generation or mobile UX — never hack around upstream app bugs in `SKILL.md`).
2. **Recent BridgeBuild Run Observations:**
   - Review any friction notes logged from internal dogfood runs across the 4 Bridge products.
3. **Bridge Build Plan Format Deltas:**
   - Check recent releases/changelogs of `io.bridgedev.bridge` for changes to Build Plan file layout, heading formats, review-check syntax, or open-decision structure.
4. **Host Harness & Directory Drift:**
   - Verify manifest compatibility across `plugin.json` (Antigravity), `.claude-plugin/` + `plugins/claude-bridge-build/` (Claude Code), `.codex-plugin/plugin.json` (Codex), `.cursor/rules/bridge-build.mdc` (Cursor), and `skills.sh` (`npx skills add BridgeDevIO/bridge-build`).
   - Run `claude plugin validate ./plugins/claude-bridge-build` and `npm test`.
5. **Directory Telemetry, Listing Status & Web Feedback Intake (Read-Only):**
   - **Claude Code Official Directory** (`https://claude.ai/directory/manage/plugins/399fdf72-3727-4a0d-a016-00d62e0afde6`): record installs, load error rate, failed installs, health status, and any new validation or policy warnings.
   - **Other directories:** verify live listing & install counts on `skills.sh` (`npx --yes skills find bridge-build`), Cursor Community Directory (`https://grok-build.directory/plugins/bridge-build`), and Google Antigravity Marketplace (`search_marketplace`).
   - **Web feedback & review notices:** check `gmail readonly search` (`ops@bridgedev.io`) and any `[BridgeBuild]`-tagged submissions routed from `bridgedev.io/feedback` (`hello@bridgedev.io` / `support@bridgedev.io`) for user friction or directory review updates.

---

## 3. Step 2 — Bounded Fix & Re-Test Loop (Max 3 Iterations)

Work strictly on a dedicated maintenance branch (e.g. `chore/monthly-YYYY-MM`). **Never push directly to `main` and never auto-tag a public release.**

For each cycle:

1. **Reproduce First:** For every accepted `BridgeBuild` improvement task, add or update a targeted mock Build Plan under `evals/fixtures/mocks/` (and an expectation in `evals/fixtures/manifest.json`) that fails before the fix.
2. **Apply Minimal Fix:** Edit `skills/bridge-build/SKILL.md`, `skills/bridge-build/scripts/validate-plan.mjs`, `.cursor/rules/bridge-build.mdc`, or templates. Keep `SKILL.md` tight—prefer clarifying or tightening wording over adding token bloat. Sync `plugins/claude-bridge-build/skills/bridge-build/SKILL.md` (keeping zero `.mjs` scripts in `plugins/claude-bridge-build/`).
3. **Verify & Score (Iteration `k` of `3`):**
   - Run `npm test`, `npm run validate:example`, and `npm run eval:corpus`.
   - Execute `BridgeBuild` end-to-end in clean temp workspaces against the targeted mock(s) + affected captured fixtures. During unattended/headless runs, Playwright headless Chromium or a live-server DOM harness is acceptable for UI checks; always stop local servers and remove temp directories between fixtures so ports never collide.
   - Measure all 8 scorecard metrics (4 Bridge App Plan Quality + 4 BridgeBuild Execution Quality).
4. **Repeat up to `3` iterations maximum** until targeted mocks and all unit/corpus checks pass cleanly.

---

## 4. Hard Stop & Escalation Gates (Pause for Founder Feedback)

**Stop the loop immediately and request HyunKi's feedback** whenever any of the following triggers:

1. **Iteration Cap Reached:** Target metric or failing mock is still not green after **3 iterations**.
2. **Stalled Metric:** The primary target metric fails to improve across **2 consecutive iterations**.
3. **Breaking Spec Change:** Fixing the issue requires modifying the open Build Plan file contract shared across the 4 Bridge products.
4. **Upstream Bridge App Root Cause:** The failure originates in the Bridge app's Build Plan generator or mobile workflow rather than `BridgeBuild` (log it in the Bridge Dev Handoff Report instead of adding brittle workarounds to `SKILL.md`).
5. **Active Marketplace Appeal / Publishing Gate:** Never merge or push to `main` if an Anthropic/Antigravity/directory submission review is in flight where pushing to `main` would auto-close an open appeal.
6. **Blocked Environment:** Auth, network, or local toolchain failure blocks verification.

---

## 5. Dual Required Outputs (End of Every Cycle)

Every monthly cycle (whether PASS or PAUSED for feedback) must emit **two artifacts**:

1. **BridgeBuild Maintenance PR / Branch + Scorecard Delta:**
   - Append the cycle entry to `metrics/history.jsonl`.
   - Run `npm run metrics:diff` and include the exact 8-metric delta table in the PR/summary.
   - Wait for HyunKi's explicit approval before merging to `main` or cutting a SemVer tag.
2. **Visual HTML Maintenance & Bridge Dev Handoff Report:**
   - Generate the visual HTML report with inline SVG plots (trend, quality breakdown, token budget) and compact action tables via `node scripts/eval-corpus.mjs --html metrics/reports/YYYY-MM-handoff.html` (or `npm run metrics:report` for `latest-handoff.html`), updating any cycle-specific Bridge App findings cleanly.
   - Link the generated HTML report in chat with a concise 3–5 bullet summary for founder review before sharing findings with Bridge developers.

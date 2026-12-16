# Bridge Dev Build Plan Workflow Handoff — YYYY-MM

- **Cycle:** `YYYY-MM` (`Tier 2` / `Tier 1`)
- **BridgeBuild Version:** `vX.Y.Z`
- **Bridge App Version Tested:** `vX.Y.Z` *(or captured corpus baseline)*
- **Status:** `PASS — Ready for PR Review` | `PAUSED — Founder Feedback Needed`

---

## 1. 8-Metric Scorecard Delta (`npm run metrics:diff`)

<!-- Paste output of `npm run metrics:diff` here -->

---

## 2. BridgeBuild Changes Proposed (Branch: `chore/monthly-YYYY-MM`)

- **Tasks Addressed:** *(Link GitHub issue numbers / friction logs)*
- **Iterations Used:** `X / 3`
- **Targeted Mock Fixtures Added/Updated:** *(List slugs under `evals/fixtures/mocks/`)*
- **Verification Results:** `npm test` (`X/X`), `npm run eval:corpus` (`X/X`), `npm run validate:example` (`PASS`), `claude plugin validate ./plugins/claude-bridge-build` (`PASS`).

---

## 3. Upstream Bridge App & Build Plan Workflow Findings (For Bridge Dev)

| Priority | Plan / Surface | Symptom & Repro | Impact on Implementation Friction | Concrete Suggestion for Bridge App |
|---|---|---|---|---|
| `HIGH` / `MED` / `LOW` | `<slug / screen>` | `<exact observed defect>` | `<e.g. ambiguous rule, port mismatch, check failure>` | `<specific schema, prompt, or UX fix>` |

---

## 4. Escalations / Decisions Needed From Founder

- [ ] Approve merging `chore/monthly-YYYY-MM` to `main` (and cutting `vX.Y.Z` if warranted)
- [ ] Review Section 3 items to forward to Bridge developers
- [ ] *(Any hard-stop blocker encountered during the 3-iteration loop)*

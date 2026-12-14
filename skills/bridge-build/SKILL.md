---
name: bridge-build
description: Execute a portable markdown Build Plan (AGENTS.md + 00_start_here.md..06_research.md, or legacy 00_index.md..07_scope.md) to build and verify an alpha product end-to-end without scope drift. Use when a workspace contains a Bridge Build Plan or when the user asks to validate, scaffold, or build from a Build Plan.
---

# BridgeBuild — Build Plan Execution Skill

Use this workflow whenever a project contains a **Build Plan** — a tight, portable markdown spec set designed to fit cleanly inside a coding agent's working context and drive an alpha build from first question to verified handoff.

---

## Supported Plan Formats

Detect which format is present in the project directory (or the path the user specifies):

1. **Current format (v0.14+ — 7 numbered files + `AGENTS.md`):**
   - `AGENTS.md` — root overlay pointing to `00_start_here.md`
   - `00_start_here.md` — session runbook (Ask → Build)
   - `01_starting_point.md` — idea, target user, what exists today
   - `02_end_point.md` — core alpha feature, screens, interface/API contract, product rules with worked examples, stand-ins, sample data
   - `03_constraints.md` — language, exact package versions, runtime/local limits, out-of-scope boundaries
   - `04_review_checks.md` — numbered runnable checks and click-throughs defining "done"
   - `05_open_questions.md` — blocking open decisions (with defaults) and non-blocking `Post-Alpha Ideas (Deferred)` (legacy v0.14 plans may label this `Suggestions`)
   - `06_research.md` — rationale for the chosen language and packages

2. **Legacy format (pre-v0.14 — 8 numbered files + `AGENTS.md`):**
   - Reading order: `00_index.md` → `07_scope.md` → `01_brief.md` → `02_user_flow.md` → `03_architecture.md` → `04_data_model.md` → `05_tasks.md` → `06_acceptance.md`.
   - Maintain status directly inside `05_tasks.md` instead of creating a separate `TASKS.md`, and use `06_acceptance.md` as the verification gate.

---

## Phase 0 — Preflight & Validation

1. If the bundled validator script (`<skill-dir>/scripts/validate-plan.mjs`, or `<repo-root>/scripts/validate-plan.mjs`) is present, run it first:
   ```bash
   node <skill-dir>/scripts/validate-plan.mjs <plan-dir>
   ```
   *(In markdown-only plugin directory installs without local scripts, perform the same required-file, check-count, missing-default, clarification-marker, and localhost-port checks directly while reading all plan files.)*
2. Read **all** plan files completely before creating source files or installing packages. Never skim or skip `03_constraints.md` or `04_review_checks.md`.
3. Check for:
   - Missing required files or validator warnings (missing defaults, localhost port mismatches between `03_constraints.md` and `04_review_checks.md`).
   - Blocking questions in `05_open_questions.md` (numbered items or `### Question N` headings) and inline `[NEEDS CLARIFICATION: ...]` markers.
   - Exact pinned versions and out-of-scope rules in `03_constraints.md`, plus any DOM selectors, routes, or function signatures referenced only in `04_review_checks.md`.

---

## Phase 1 — Ask (Single Bounded Batch)

- If `05_open_questions.md` contains blocking open decisions (or the plan contains unresolved `[NEEDS CLARIFICATION: ...]` markers):
  1. Present **all** blocking questions in **one numbered batch**, showing each question, its declared default, and which file/behavior changes based on the answer.
  2. Ask the user to reply with their choices (or reply `defaults` to **accept declared defaults** for all blocking open decisions). Explicitly state in your prompt that accepting declared defaults applies **only** to `## Open Decisions` and does **not** include items under `## Post-Alpha Ideas (Deferred)`.
  3. **STOP and wait once.** Do not start writing application code until the user replies.
  4. Apply each explicit answer; apply the declared default for any open decision the user leaves unanswered.
- If `05_open_questions.md` has **no** blocking questions, skip waiting and proceed straight to Phase 2.
- **`Post-Alpha Ideas (Deferred)` section (Precedence):** Never block on `## Post-Alpha Ideas (Deferred)` (or legacy `## Suggestions`). Even if a generated `00_start_here.md` tells you to apply defaults to "suggestions", `BridgeBuild` keeps deferred/post-alpha items out of the alpha build unless the user explicitly opts into one, and lists them in the final Alpha Handoff.

---

## Phase 2 — Build Plan Breakdown (`TASKS.md`)

For v0.14+ plans (which intentionally ship without a pre-baked task list):

1. Create `TASKS.md` in the project root with small, ordered, vertical tasks derived from `02_end_point.md`, `03_constraints.md`, and `04_review_checks.md`.
2. Structure each task with:
   - ID (`T01`, `T02`, ...)
   - Status (`[ ]` / `[x]`)
   - Concrete deliverable (file(s), route(s), or screen(s))
   - Explicit verification command or interactive check tied back to `04_review_checks.md`
3. Keep the task list strictly inside `03_constraints.md` scope — zero bonus features, zero speculative abstractions.
4. **Retention:** `TASKS.md` remains at the project root after Phase 5 as a completed build log (all tasks marked `[x]`) unless the user explicitly asks to remove it.

---

## Phase 3 — Disciplined Build Loop

Execute tasks in order from `TASKS.md` (or `05_tasks.md` for legacy plans):

1. **Enforce `03_constraints.md` strictly:**
   - Use the exact language, framework, and package versions specified.
   - Do **not** add unapproved dependencies, auth systems, databases, or cloud services marked out of scope.
   - If a pinned package version fails to install or has a hard incompatibility, record the exact error and smallest compatible workaround as a one-line deviation note in `TASKS.md`.
2. **Use declared stand-ins and sample data (`02_end_point.md`):**
   - Whenever the plan specifies a stand-in (mock API, seeded local file, deterministic stub) for a paid service or hardware input, implement that exact stand-in and load the plan's sample data so every screen works out of the box locally.
3. **Verify every task before marking it done:**
   - Run commands inside the plan's declared runtime/venv (e.g., `.venv`) and adapt POSIX-only shell syntax (`rm -f`, `python3`) cleanly on Windows/PowerShell without altering check semantics (log the OS adaptation in `TASKS.md`).
   - Run the task's check, fix errors immediately, and update `TASKS.md` (`[x]` + optional one-line deviation note).
   - Exercise every button, form, route, and state transition you implement — do not leave stubbed handlers or dead buttons.
4. **Stay within scope:**
   - If you spot an ambiguity or tempting enhancement mid-build, do **not** widen scope silently; note it under Deviations / Follow-ups for the Alpha Handoff.

---

## Phase 4 — Fresh-Eyes Verification Gate

Before declaring the build complete:

1. Run **every numbered check** in `04_review_checks.md` (or `06_acceptance.md` for legacy plans), in order, against the live local build.
   - Whenever a check specifies opening a web UI or clicking/interacting with UI elements, exercise the live rendered page in a real browser (not just an HTTP `GET /` status `200` check).
2. Confirm for each check:
   - Exact command or click-through performed
   - Whether it ran against real input or the plan's declared stand-in
   - Actual observed result vs. expected result (`PASS` / `FAIL`)
3. If **any** check fails due to an implementation bug, fix the root cause and re-run the affected checks (plus a clean full pass) until every check passes. Never report "done" with an unexecuted check or an unfixed code defect.
4. **Spec Contradiction Integrity Rule:** If a check in `04_review_checks.md` directly contradicts `02_end_point.md` invariants (e.g., an impossible arithmetic expectation or conflicting localhost port), do **not** corrupt valid product rules to force a literal pass. Preserve `02_end_point.md` correctness, probe `127.0.0.1` cleanly if `localhost` hits IPv6 fallback quirks, report both literal and rule-verified results honestly in Phase 5, and log the exact spec defect under Deviations.
5. **Leave-Clean Handoff:**
   - Reset or delete verification-mutated local data files (e.g., `./data/*.json`, local SQLite files, or temp fixtures) so the next cold start boots cleanly from the plan's declared seed/sample data — unless the user explicitly asked to keep the verification test state.
   - Record whether the local dev server was stopped or left running (including its URL/port if running) so you can report it clearly in Phase 5.

---

## Phase 5 — Alpha Handoff Report

Once every check in `04_review_checks.md` passes, present a concise handoff report:

1. **How to run the alpha locally** (exact install/start commands and URL/CLI command).
2. **Local Environment & Clean-State Status** — explicitly state whether verification-mutated local data was reset to clean seed state and whether the local server was **stopped** or **left running** (with URL/port if running).
3. **Review Check Results** — numbered table matching `04_review_checks.md` with `PASS` status (or literal vs. rule-verified status if a spec contradiction was logged under Deviations) and observed output.
4. **Decisions, Deviations & `TASKS.md`** — answers applied from `05_open_questions.md`, any deviation notes logged in `TASKS.md`, and confirmation that `TASKS.md` remains at the project root as a completed build log (all tasks marked `[x]`) unless the user asks to remove it.
5. **Post-Alpha Ideas (Deferred)** — every item from the `Post-Alpha Ideas (Deferred)` (or legacy `Suggestions`) section of `05_open_questions.md` so the user can decide what to tackle next.

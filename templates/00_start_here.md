# Start Here

Run this build session in two phases. Read all numbered files (`01` through `06`) completely before taking action.

## Phase 1 — Ask

1. Check `05_open_questions.md` under **Open decisions** (and scan all files for `[NEEDS CLARIFICATION: ...]`).
2. If there are blocking open decisions, ask them all in a single numbered message, showing each question's default.
3. Wait once for the user's reply. Apply explicit answers; take each question's declared default for anything left unanswered.
4. Do **not** block on the **Post-Alpha Ideas (Deferred)** section of `05_open_questions.md` — keep those ideas out of the alpha build and list them in the final handoff.

## Phase 2 — Build & Verify

1. Create `TASKS.md` in the project root with small, ordered tasks covering `02_end_point.md` within the exact limits of `03_constraints.md`.
2. Build without stopping until every numbered check in `04_review_checks.md` passes:
   - Fix errors as they appear instead of skipping features.
   - Use declared stand-ins and sample data from `02_end_point.md` for external services or hardware the alpha does not connect to yet.
   - Exercise every button, form, route, and edge case you implement.
   - Do **not** widen scope or add unapproved packages beyond `03_constraints.md`.
3. Update `TASKS.md` as each task passes, adding a one-line deviation note if anything diverged.
4. Run every numbered check in `04_review_checks.md` against the finished local build and report the results alongside deferred post-alpha ideas.

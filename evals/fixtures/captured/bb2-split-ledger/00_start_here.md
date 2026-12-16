# Start here

You are building a small local alpha, in Python, from the files of this plan. You work in two phases. Do them in order.

## The files

1. `00_start_here.md`: how to run this session
2. `01_starting_point.md`: the idea, who it is for, and what exists today
3. `02_end_point.md`: the alpha in detail: screens, rules with worked examples, stand-ins, sample data
4. `03_constraints.md`: the language, the exact packages, and the limits
5. `04_review_checks.md`: the checks that decide when you are done
6. `05_open_questions.md`: the open decisions to ask the user first, and suggestions that do not block the build
7. `06_research.md`: the research behind the language and packages
8. `AGENTS.md`: the overlay your coding tool reads first; it points to `00_start_here.md`

Read every file once, in this order, before Phase 1. The plan consists of these files and no others; do not look for anything else.

## Phase 1: ask the user

1. Open `05_open_questions.md`.
2. Ask the user each question under "Open decisions" in it, all together, in one message. Do not ask about the suggestions.
3. For any question the user leaves unanswered, take its stated default.
4. Apply every answer, and every default taken, to your understanding of the plan. The part of the plan each answer changes is named under the question. Take the default of any suggestion too.
5. Tell the user, in one short message, that you are starting the build and will not stop to ask anything more.

If `05_open_questions.md` has no open decisions, skip straight to Phase 2.

## Phase 2: build without stopping

From here on you do not ask the user anything. You keep going until every check in `04_review_checks.md` passes.

1. Create `TASKS.md` in the project folder. It is your own task list: write it, order it and update it as you work. Tick a task off when it is done, and add tasks as you find them.
2. Set up the project exactly as `03_constraints.md` says: the language, the exact packages and their versions, and nothing else.
3. Build the alpha described in `02_end_point.md`: the one core feature, each screen and what is on it, and each rule with its worked examples. Where the plan declares a stand-in, build exactly that stand-in and nothing else faked.
4. Run the checks in `04_review_checks.md` in order. Click-through checks run with Playwright for Python driving headless Chromium, as `03_constraints.md` states.
5. When a check fails, or any command errors, find the cause and fix it, then run the check again. Do this as often as it takes.
6. Exercise every button and feature you implement, yourself, by running it. A feature you have not run has not been built.
7. Do not widen the scope. Build what `02_end_point.md` describes and what `03_constraints.md` allows. Anything listed as out of scope stays out.
8. Keep `TASKS.md` current until the last check passes.

## Done

You are done when every check in `04_review_checks.md` passes in a single run, and the alpha runs locally on this machine. Then tell the user how to start it and which checks passed, and list any suggestions in `05_open_questions.md` with the default you took for each.

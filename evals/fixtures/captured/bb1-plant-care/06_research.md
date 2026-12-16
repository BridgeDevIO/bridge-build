# Research

## Research notes

- Comparable products:
  - Plantjes: A local-first plant care app for tracking houseplants and garden plants, keeping records, notes, and care history locally via IndexedDB with optional cloud sync.
  - Tropical Roots Maui Plant Manager: A single-file progressive web app (PWA) for cultivation and plant tracking with no accounts, no ads, and local data persistence via browser storage.
  - Plant Tracker applications (various open-source mobile/web utilities): Simple standalone trackers focusing on plant care schedules, watering dates, intervals, and location groupings without complex enterprise dependencies.

- Python libraries for main jobs:
  - schedule: A lightweight job-scheduling library for human-friendly periodic tasks and intervals.
  - APScheduler (Advanced Python Scheduler): A robust in-process task scheduler allowing interval-based and calendar-based job execution.
  - SQLModel / Pydantic: Widely used for data validation, typing, and light local data modeling (e.g., SQLite/JSON interfaces).

- Rust libraries for main jobs:
  - Clokwerk: A simple, user-friendly task scheduler inspired by Python's schedule, using a fluent DSL for time-based intervals.
  - Chrono: The standard library for date and time handling, essential for calculating watering due dates, intervals, and date-diff comparisons.
  - Serde: The standard framework for serializing and deserializing data structures (such as flat JSON persistence layers for offline-first local state).

## Why Python

Python provides native date math and fast JSON file persistence, pairing smoothly with a lightweight web server for local template rendering.

## Why each package

- `jinja2`: Renders local HTML templates for the plant dashboard and creation screens.
- `playwright`: Runs the click-through checks in a headless browser.

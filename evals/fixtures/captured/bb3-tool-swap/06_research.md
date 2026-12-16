# Research

## Research notes

Comparable products:
- HomeBox (SysAdminsMedia): An open-source inventory and organization system built specifically for home users to catalog possessions, track locations, and manage items.
- InvenTree: A robust open-source inventory management system providing stock control, part tracking, and location management.
- Snipe-IT: An open-source asset management system focused on check-in/check-out workflows, asset assignment to users, and tracking due dates.
- The Lend Engine: A dedicated web-based platform tailored for tool libraries to handle equipment bookings, item availability, member management, and loan histories.

Python and Rust libraries:
- Python (FastAPI / Flask / Django): FastAPI and Flask provide lightweight backends and REST APIs well-suited for progressive web applications, while built-in libraries like `json`, `csv`, and `datetime` handle lightweight data serialization and date arithmetic.
- Python (Pydantic): Used extensively for data validation, ensuring configuration files and API inputs match expected schemas.
- Rust (Serde): The standard serialization/deserialization library for Rust, heavily used for mapping JSON configuration and state structures.
- Rust (Actix-web / Axum): High-performance, ergonomic web frameworks used to build lightning-fast backend services or local alpha servers.

## Why Python

Python provides native sqlite3 and lightweight web serving with Flask to deliver local server-rendered HTML templates without build tools.

## Why each package

- `flask`: Provides local HTTP routing, request parsing, and HTML template rendering.
- `playwright`: Runs the click-through checks in a headless browser.

# Constraints

## Language & Runtime

- Language: JavaScript (Node.js 20+ ESM, zero build step)
- UI / Delivery: Local HTTP server on `http://127.0.0.1:3100` serving plain HTML/CSS/JS frontend + JSON API (`/api/books`)

## Exact Packages

- None — implement with Node.js built-ins (`node:http`, `node:fs`, `node:path`, `node:crypto`, `node:test`) so `node src/server.mjs` and `node --test` run with zero install friction.

## Limits & Scope Boundaries

- **Local only:** Binds to `127.0.0.1:3100`; no external network requests at runtime.
- **Persistence:** Atomic write to local JSON file `./data/books.json` (write temp file + rename).
- **Out of scope for this alpha:**
  - User login, multi-user sync, or cloud hosting
  - Live Goodreads / Open Library / Amazon metadata scraping
  - CSV import/export or Goodreads migration
  - Reading progress percentage or page-count tracking

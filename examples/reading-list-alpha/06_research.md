# Research

## Why This Language & Runtime

- Node.js 20+ ESM is pre-installed on most developer machines and ships a built-in HTTP server, file APIs, and `node:test` runner, removing bundler and dependency setup friction for a single-user local alpha.
- A single JSON store (`./data/books.json`) written atomically handles hundreds of books instantaneously without native SQLite compilation issues across OSes.

## Why Each Package

- **Zero external packages:** All required capabilities (HTTP routing, JSON persistence, title normalization, HTML rendering, automated testing) are trivial in Node stdlib, avoiding dependency drift and lockfile bloat.

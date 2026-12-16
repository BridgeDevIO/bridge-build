# ReleaseGate — Engineering Specification (RFC-014)

## 1. Purpose & Audience
Release engineers and solo maintainers need a fast, zero-dependency local web board to track go/no-go release checklists for an upcoming software release (e.g., `v1.4.0`) and compute an unambiguous shipping verdict (`READY` vs `BLOCKED`).

## 2. Explicit Technical Constraints (Non-Negotiable)
- **Runtime & Language:** Node.js 20+ (ESM, zero third-party runtime npm packages — use Node built-ins `node:http`, `node:fs`, `node:path`, `node:url`, `node:crypto`).
- **Port:** Serve both the HTML UI and JSON API on `http://localhost:8000` (bind `127.0.0.1` / `localhost` port `8000`).
- **Storage:** Local JSON file at `./data/releases.json` (auto-created from seed data if missing).
- **Out of Scope:** GitHub Actions webhook ingestion, user authentication, multi-repo federation, Slack notifications, and database servers.

## 3. Data Model & Domain Rules
A **Release** has:
- `id`: string (slug or UUID)
- `version`: non-empty string (e.g., `"v1.4.0"`)
- `gates`: array of `{ id, title, required: boolean, status: "pending" | "passed" | "failed" }`

**Verdict Rule (`computeVerdict`):**
- If **any** gate with `required: true` has `status === "failed"` → verdict is `"BLOCKED"`.
- Else if **all** gates with `required: true` have `status === "passed"` (and at least one required gate exists) → verdict is `"READY"`.
- Otherwise → verdict is `"IN_PROGRESS"`.
- Non-required (`required: false`) gates are informational only and must never block a release or prevent `"READY"`.

## 4. HTTP Interface Contract
- `GET /` — Serves single-page HTML dashboard listing releases, each release's computed verdict badge, and interactive buttons to cycle/set each gate status (`passed` / `failed` / `pending`) plus a form to create a new release.
- `GET /api/releases` — Returns `200 OK` JSON array of releases (each enriched with computed `verdict`).
- `POST /api/releases` — Creates a release with `{ version, gates }`. Returns `201 Created` with the created release + `verdict`, or `400 Bad Request` if `version` is empty or `gates` is empty/invalid.
- `PATCH /api/releases/:id/gates/:gateId` — Updates `{ status }` (`"pending" | "passed" | "failed"`). Returns `200 OK` with updated release + recalculated `verdict`, `400 Bad Request` on invalid status, or `404 Not Found` if release or gate does not exist.
- `DELETE /api/releases/:id` — Deletes a release. Returns `200 OK` `{ deleted: id }` or `404 Not Found`.

## 5. UI Contract
- Dashboard container `#release-list` showing each release card with version, verdict badge (`.verdict-badge`), and gate controls.
- Create-release form `#create-release-form` with inputs `#version-input`, `#gates-input` (comma-separated required gate titles), and submit button `#create-release-btn`.
- Each gate row has buttons to set status to Passed, Failed, or Pending and updates the release verdict immediately without manual page reload.

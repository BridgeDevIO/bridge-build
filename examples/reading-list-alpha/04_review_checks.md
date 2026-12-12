# Review Checks

Every numbered check below must pass before the alpha is considered done.

1. **Automated Rule Tests** *(real input)*
   - Run: `node --test`
   - Expected: Exits `0` and verifies title normalization, duplicate merging (`sources.length` increments without creating a second book), count-based ranking, and empty-field `400` validation.

2. **Cold Start & Sample Seed** *(declared stand-in / seeded sample data)*
   - Run: Delete `./data/books.json`, start `node src/server.mjs`, and request `GET http://127.0.0.1:3100/api/books`.
   - Expected: `HTTP 200` returning the 2 seeded books with `"The Design of Everyday Things"` (`2 recs`) ranked first.

3. **Duplicate Merge End-to-End** *(real input)*
   - Action: `POST http://127.0.0.1:3100/api/books` with `{ "title": "the design of everyday things!", "source": "Alex", "note": "Mentioned at coffee" }`.
   - Expected: `HTTP 200`, total book count stays `2`, and `"The Design of Everyday Things"` now has `3` sources including `"Alex"`.

4. **Status Update, Filter & Restart Persistence** *(real input)*
   - Action: Change `"The Design of Everyday Things"` status to `finished` via `PATCH /api/books/:id`, restart `node src/server.mjs`, then open `http://127.0.0.1:3100` and click the `Finished` filter pill.
   - Expected: `"The Design of Everyday Things"` persists as `finished` across restart and is the only book shown under the `Finished` filter.

5. **Validation Error Path** *(real input)*
   - Action: `POST http://127.0.0.1:3100/api/books` with `{ "title": "   ", "source": "Sam" }`.
   - Expected: `HTTP 400` with `{ "error": "Title and source are required." }` and `./data/books.json` unchanged.

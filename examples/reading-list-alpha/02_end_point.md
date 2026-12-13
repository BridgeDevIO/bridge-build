# End Point (The Alpha)

## Core Feature

Capture a book recommendation (title, author, recommender/source, and short note), automatically merge duplicate recommendations by normalized title into a single book card with a recommendation counter, filter by reading status (`queued`, `reading`, `finished`), and persist locally to a JSON file.

## Screens & Surfaces

### 1. Queue View (`GET /`)
- **Header:** App title, status filter pills (`All`, `Queued`, `Reading`, `Finished`), and a `+ Add Recommendation` toggle/form.
- **Add form:** Inputs for `Title` (required), `Author` (optional), `Source / Who recommended` (required), and `Why / Note` (optional), plus a `Save` button.
- **Book list:** Sorted by `sources.length` descending, then `updatedAt` descending. Each card shows:
  - Title, Author, Recommendation count badge (e.g., `2 recs`), Status dropdown (`queued` / `reading` / `finished`), and expandable list of source attributions (`source` + `note` + date).

## Interface / API Contract

| Method | Route | Request Body | Expected Status & Response |
|---|---|---|---|
| `GET` | `/` | None | `200` HTML Queue View UI |
| `GET` | `/api/books` | None | `200` JSON array of books sorted by `sources.length` desc, then `updatedAt` desc |
| `POST` | `/api/books` | `{ title, author?, source, note? }` | `201` new book created; `200` merged into existing book (normalized title match, appends to `sources`, book count unchanged); `400` `{ "error": "Title and source are required." }` when `title` or `source` is blank (`./data/books.json` unchanged) |
| `PATCH` | `/api/books/:id` | `{ status }` (`queued` \| `reading` \| `finished`) | `200` updated book persisted to `./data/books.json`; `400` invalid status; `404` unknown book ID |

## Product Rules (With Worked Examples)

1. **Duplicate Merging by Normalized Title:** Normalize titles by lowercasing, trimming whitespace, removing punctuation (`.,:;!?"'`), and collapsing multiple spaces. If a book with the same normalized title already exists, append the new `{ source, note, addedAt }` entry to `book.sources` instead of creating a duplicate card.
   - *Worked example:* Adding `"The Design of Everyday Things"` (source: `"Maya"`) when `"the design of everyday things!"` (source: `"Lenny's Podcast"`) already exists merges into **1 book** with `sources.length === 2` (`"Lenny's Podcast"`, `"Maya"`).
2. **Ranking by Recommendation Count:** Books with more recommendations appear higher in the queue so repeatedly recommended books surface first.
   - *Worked example:* Book A (`2 recs`) always ranks above Book B (`1 rec`) even if Book B was added more recently.
3. **Validation:** Submitting an empty `Title` or empty `Source` returns `HTTP 400` and displays an inline validation message without modifying `./data/books.json`.
   - *Worked example:* `POST /api/books` with `{ "title": "   ", "source": "Sam" }` returns `400` with `{ "error": "Title and source are required." }`.

## Stand-Ins (External Services & Hardware)

- **Book cover art / ISBN lookup (Open Library API):** Not called in the alpha. Stand-in: deterministic monogram badge rendered from the first letter of the book title.

## Sample Data

Seed `./data/books.json` automatically on first launch if the file does not exist:

```json
[
  {
    "id": "book-design-everyday-things",
    "normalizedTitle": "the design of everyday things",
    "title": "The Design of Everyday Things",
    "author": "Don Norman",
    "status": "queued",
    "updatedAt": "2026-12-01T10:00:00.000Z",
    "sources": [
      {
        "source": "Lenny's Podcast",
        "note": "Referenced during the onboarding friction episode",
        "addedAt": "2026-11-28T15:00:00.000Z"
      },
      {
        "source": "Maya",
        "note": "Said chapter 1 changed how she reviews mobile UI",
        "addedAt": "2026-12-01T10:00:00.000Z"
      }
    ]
  },
  {
    "id": "book-staff-engineers-path",
    "normalizedTitle": "the staff engineers path",
    "title": "The Staff Engineer's Path",
    "author": "Tanya Reilly",
    "status": "reading",
    "updatedAt": "2026-12-02T09:00:00.000Z",
    "sources": [
      {
        "source": "Engineering Slack #books",
        "note": "Good section on writing technical RFCs",
        "addedAt": "2026-12-02T09:00:00.000Z"
      }
    ]
  }
]
```

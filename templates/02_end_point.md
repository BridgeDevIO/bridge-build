# End Point (The Alpha)

## Core Feature

<!-- The one end-to-end capability this alpha proves. -->
<Describe the single core workflow from start to finish.>

## Screens & Surfaces

### 1. <Primary Screen / Command>
- What is shown: <Elements, fields, states>
- Actions: <Buttons, inputs, keyboard shortcuts, and what each does>

### 2. <Secondary Screen / Detail View (if needed)>
- What is shown: <Elements, fields, states>
- Actions: <Buttons and state transitions>

## Interface / API Contract

<!-- Declare every HTTP route, CLI command, DOM element ID/selector, method, and expected status/exit code referenced in 04_review_checks.md. -->

| Method / Command | Route / Target | Request / Input | Expected Status & Response |
|---|---|---|---|
| `GET` | `/<resource>` | None | `200` JSON list of items |
| `POST` | `/<resource>` | `<JSON fields>` | `201` created; `200` merged/updated (if idempotent); `400` validation error |
| `PATCH` | `/<resource>/:id` | `<Partial update>` | `200` updated item; `400` invalid input; `404` not found |

## Product Rules (With Worked Examples)

1. **<Rule Name>:** <Exact deterministic rule.>
   - *Worked example:* Input `<A>` → Result `<B>`.
2. **<Rule Name>:** <Exact deterministic rule.>
   - *Worked example:* Input `<C>` → Result `<D>`.

## Stand-Ins (External Services & Hardware)

<!-- Explicitly state what stands in for anything an alpha cannot call live (auth, paid APIs, camera, trained models). -->
- **<External dependency>:** Replaced by <local JSON file / deterministic mock / seeded fixture>.

## Sample Data

<!-- Concrete seed records loaded on first run so the alpha is immediately usable and testable. For date-sensitive apps, use relative dates or a declared date stand-in. -->
```json
[
  {
    "id": "sample-1",
    "title": "<Example item>"
  }
]
```

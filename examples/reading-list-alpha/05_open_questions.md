# Open Questions

## Open Decisions

1. **Should duplicate matching ignore author differences when titles match?**
   - **Default:** Match strictly on normalized title alone (`02_end_point.md` Rule 1), keeping the first non-empty author.
   - **Changes:** If "no", `02_end_point.md` Rule 1 requires both normalized title and normalized author to match before merging.

## Post-Alpha Ideas (Deferred)

1. **Markdown export button** — Deferred for post-alpha; alpha keeps persistence in `./data/books.json` only.
2. **Search input by recommender name** — Deferred for post-alpha; alpha uses status filter pills only.

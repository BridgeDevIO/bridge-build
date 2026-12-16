# Review Checks

1. **Seed load** — Request `GET http://127.0.0.1:4100/bookmarks` and expect 200 with 2 seeded bookmarks.
2. **Filter by tag** — Request `GET http://127.0.0.1:4100/bookmarks?tag=dev` and expect matching items only.

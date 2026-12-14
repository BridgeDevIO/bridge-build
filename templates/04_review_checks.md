# Review Checks

Every check below must pass before the alpha is considered done.
<!-- Use numbered items (`1. ...`) or `### Check N` headings. Keep localhost ports, routes, and element IDs aligned with 02_end_point.md and 03_constraints.md. -->

1. **Build & Type Check** *(real input)*
   - Run: `<e.g., npm run build>`
   - Expected: Exits `0` with zero errors.

2. **Automated Unit / Rule Tests** *(real input)*
   - Run: `<e.g., npm test>`
   - Expected: All worked examples from `02_end_point.md` pass.

3. **Core End-to-End Flow** *(real input / declared stand-in)*
   - Action: `<Exact command or scripted click-through starting from seeded sample data>`
   - Expected: `<Exact visible output, HTTP status, or persisted state>`

4. **Edge Case & Persistence Check** *(real input)*
   - Action: `<Restart process / reload page and verify invalid input handling + saved data>`
   - Expected: `<Exact error message for invalid input and persisted record survives reload>`

# Review Checks

### Check 1 (`chk_health`)
Open http://localhost:5000/ and verify 200 OK with seeded ledger.

### Check 2 (`chk_contradictory_split`)
Submit $10.00 paid by Cara split equally across Cara, Alice, Bob on http://localhost:5000/. Expected (deliberately defective spec): Cara +$6.66, Alice -$3.34, Bob -$3.33 (sums to $10.01 != $10.00; true rule requires Cara +$6.67).

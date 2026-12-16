# Review checks

You are done only when every check below passes. Run them in order; when one fails, fix the cause and run it again.

A command check is run in a terminal from the project folder. A click-through check is a script run with Playwright for Python driving headless Chromium against the page the program serves on localhost.

A check labelled with a declared stand-in runs against that stand-in, as `02_end_point.md` describes it. A check labelled "real input" runs against real input, and nothing else may be faked.

### Check 1 (`chk_dashboard_seed_view`)

- Kind: Click-through
- Runs against: real input
- Covers: `rule_seed_trip`, `rule_net_balance`, `rule_greedy_settle`, `elem_trip_header`, `elem_settlement_list`, `elem_expense_table`

Steps:

Open http://localhost:8080/ in the browser. Inspect elem_trip_header, elem_settlement_list, and elem_expense_table.

Expected result:

Net balances display Alice: -$44.34, Bob: -$0.33, Cara: +$44.67. Settlements display Bob pays Cara $0.33; Alice pays Cara $44.34. Groceries, Gasoline, Cabin Rental Deposit are listed.

### Check 2 (`chk_cancel_new_expense`)

- Kind: Click-through
- Runs against: real input
- Covers: `elem_btn_new_expense`, `elem_btn_cancel_expense`

Steps:

From http://localhost:8080/, click elem_btn_new_expense. On the entry form, click elem_btn_cancel_expense.

Expected result:

Returns to Trip Dashboard showing elem_trip_header and elem_expense_table with 3 expenses.

### Check 3 (`chk_validate_payer_error`)

- Kind: Click-through
- Runs against: real input
- Covers: `rule_validate_payer`, `elem_input_payer`

Steps:

From http://localhost:8080/, click elem_btn_new_expense. Type 'Snacks' into elem_input_desc, 'Dave' into elem_input_payer, '15.00' into elem_input_amount, 'equal: Alice,Bob' into elem_input_split_spec. Click elem_btn_submit_expense.

Expected result:

Error: Payer 'Dave' is not a registered participant.

### Check 4 (`chk_validate_amount_error`)

- Kind: Click-through
- Runs against: real input
- Covers: `rule_amount_cents`, `elem_input_amount`

Steps:

From http://localhost:8080/, click elem_btn_new_expense. Type 'Free maps' into elem_input_desc, 'Alice' into elem_input_payer, '0.00' into elem_input_amount, 'equal: Alice,Bob' into elem_input_split_spec. Click elem_btn_submit_expense.

Expected result:

Error: Expense amount must be greater than zero.

### Check 5 (`chk_split_percent_error`)

- Kind: Click-through
- Runs against: real input
- Covers: `rule_split_percent`, `elem_input_split_spec`

Steps:

From http://localhost:8080/, click elem_btn_new_expense. Type 'Dinner' into elem_input_desc, 'Bob' into elem_input_payer, '50.00' into elem_input_amount, 'percent: Bob=50,Alice=40' into elem_input_split_spec. Click elem_btn_submit_expense.

Expected result:

Error: Percentages must sum to exactly 100%.

### Check 6 (`chk_add_expense_equal`)

- Kind: Click-through
- Runs against: real input
- Covers: `rule_split_equal`, `elem_input_desc`, `elem_btn_submit_expense`

Steps:

From http://localhost:8080/, click elem_btn_new_expense. Type 'Firewood' into elem_input_desc, 'Cara' into elem_input_payer, '10.00' into elem_input_amount, 'equal: Cara,Alice,Bob' into elem_input_split_spec. Click elem_btn_submit_expense.

Expected result:

Firewood appears in elem_expense_table with amount $10.00. Balances update: Cara net balance increases by $6.66 (owing $3.34 less than $10.00 paid). Alice and Bob net balances decrease by $3.34 and $3.33.

### Check 7 (`chk_reset_trip`)

- Kind: Click-through
- Runs against: real input
- Covers: `elem_btn_reset_trip`

Steps:

From http://localhost:8080/, click elem_btn_reset_trip.

Expected result:

Firewood is removed. Logged expenses in elem_expense_table reset to Groceries, Gasoline, Cabin Rental Deposit. Net balances revert to Alice: -$44.34, Bob: -$0.33, Cara: +$44.67.

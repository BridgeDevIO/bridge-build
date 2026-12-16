# Review checks

You are done only when every check below passes. Run them in order; when one fails, fix the cause and run it again.

A command check is run in a terminal from the project folder. A click-through check is a script run with Playwright for Python driving headless Chromium against the page the program serves on localhost.

A check labelled with a declared stand-in runs against that stand-in, as `02_end_point.md` describes it. A check labelled "real input" runs against real input, and nothing else may be faked.

### Check 1 (`check_dashboard_display`)

- Kind: Click-through
- Runs against: declared stand-in standin_current_date, standin_neighbor_presets
- Covers: `rule_status_display`, `rule_overdue_check`, `rule_table_order`, `elem_tool_table`

Steps:

Open http://localhost:5000 in the browser. Inspect the tool table rows and their ordering.

Expected result:

ID: 1 | Stud Finder | Available
ID: 2 | Drill | Borrowed | Carol Davis | 2025-05-10 | Overdue
ID: 3 | Ladder | Available
ID: 4 | Pressure Washer | Borrowed | Alice Martin | 2025-05-20 | No

### Check 2 (`check_add_tool`)

- Kind: Click-through
- Runs against: declared stand-in standin_neighbor_presets
- Covers: `rule_add_tool`, `rule_submission_redirect`, `elem_nav_add`, `elem_tool_name_input`, `elem_owner_select`, `elem_condition_input`, `elem_submit_tool`

Steps:

On http://localhost:5000, click 'List a New Tool'. On screen_add_tool, enter 'Hedge Trimmer' in Tool Name, select 'Alice Martin' in Owner, enter 'Sharp blades, clean cord' in Condition Notes, and click 'Add Tool'.

Expected result:

Tool Library Dashboard
Hedge Trimmer | Alice Martin | Sharp blades, clean cord | Available | - | - | No

### Check 3 (`check_checkout_owner_prevented`)

- Kind: Click-through
- Runs against: declared stand-in standin_neighbor_presets
- Covers: `rule_prevent_owner_borrow`, `elem_checkout_btn`, `elem_borrower_select`

Steps:

On http://localhost:5000, click 'Check Out' for tool ID 3 'Ladder' owned by 'Carol Davis'. Inspect the options in the Borrower dropdown.

Expected result:

['Alice Martin', 'Bob Chen', 'Dave Evans']

### Check 4 (`check_checkout_confirm`)

- Kind: Click-through
- Runs against: declared stand-in standin_current_date, standin_neighbor_presets
- Covers: `rule_checkout_tool`, `rule_submission_redirect`, `elem_due_date_input`, `elem_submit_checkout`

Steps:

On screen_checkout for 'Ladder', select 'Dave Evans' in Borrower, enter '2025-06-01' in Return Due Date, and click 'Confirm Check Out'.

Expected result:

Tool Library Dashboard
Ladder | Carol Davis | 16ft aluminum extension | Borrowed | Dave Evans | 2025-06-01 | No

### Check 5 (`check_return_tool`)

- Kind: Click-through
- Runs against: real input
- Covers: `rule_return_tool`, `elem_return_btn`

Steps:

On http://localhost:5000, locate the row for 'Pressure Washer' (ID 4) and click 'Mark Returned'.

Expected result:

Pressure Washer | Dave Evans | Electric 2000 PSI | Available | - | - | No

### Check 6 (`check_capacity_limit`)

- Kind: Command
- Runs against: real input
- Covers: `rule_capacity_limit`

Steps:

python -c "import app; app.set_tool_count(500); client = app.app.test_client(); res = client.post('/tools/add', data={'name': 'Mower', 'owner': 'Alice Martin', 'condition': 'Good'}); print(res.get_data(as_text=True))"

Expected result:

Maximum tool limit of 500 reached

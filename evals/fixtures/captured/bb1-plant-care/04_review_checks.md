# Review checks

You are done only when every check below passes. Run them in order; when one fails, fix the cause and run it again.

A command check is run in a terminal from the project folder. A click-through check is a script run with Playwright for Python driving headless Chromium against the page the program serves on localhost.

A check labelled with a declared stand-in runs against that stand-in, as `02_end_point.md` describes it. A check labelled "real input" runs against real input, and nothing else may be faked.

### Check 1 (`chk_seed_plants`)

- Kind: Command
- Runs against: real input
- Covers: `r_seed_plants`

Steps:

rm -f plants.json && python3 -c "from app import load_plants; print([p['name'] for p in load_plants()])"

Expected result:

['Monstera', 'Snake Plant', 'Pothos']

### Check 2 (`chk_due_and_sort`)

- Kind: Command
- Runs against: real input
- Covers: `r_due_calc`, `r_sort_order`, `el_plant_list`

Steps:

python3 -c "from app import calculate_due_and_sort; plants=[{'id':'1','name':'A','room':'R','interval_days':7,'last_watered':'2025-05-01'},{'id':'2','name':'B','room':'R','interval_days':7,'last_watered':'2025-05-03'},{'id':'3','name':'C','room':'R','interval_days':7,'last_watered':'2025-05-06'}]; res=calculate_due_and_sort(plants, today='2025-05-10'); print([(p['name'], p['status'], p['days']) for p in res])"

Expected result:

[('A', 'Overdue', -2), ('B', 'Due Today', 0), ('C', 'Upcoming', 3)]

### Check 3 (`chk_validation`)

- Kind: Command
- Runs against: real input
- Covers: `r_validate_plant`

Steps:

python3 -c "from app import validate_plant; print(validate_plant({'name':'Ficus','room':'Office','interval_days':5,'last_watered':'2025-05-01'}, count=3)); print(validate_plant({'name':'','room':'Office','interval_days':0,'last_watered':'invalid'}, count=500))"

Expected result:

True
False

### Check 4 (`chk_filter_ui`)

- Kind: Click-through
- Runs against: real input
- Covers: `r_filter_plants`, `el_room_filter`, `el_status_filter`

Steps:

Open http://localhost:8000. Select 'Living Room' in el_room_filter. Select 'Overdue' in el_status_filter.

Expected result:

Monstera

### Check 5 (`chk_water_action`)

- Kind: Click-through
- Runs against: real input
- Covers: `r_water_action`, `el_water_btn`

Steps:

Open http://localhost:8000. Click el_water_btn on the Monstera plant card.

Expected result:

Upcoming

### Check 6 (`chk_nav_add_cancel`)

- Kind: Click-through
- Runs against: real input
- Covers: `r_nav_add`, `r_nav_cancel`, `el_new_plant_btn`, `el_cancel_btn`

Steps:

Open http://localhost:8000. Click el_new_plant_btn. Click el_cancel_btn.

Expected result:

Houseplant Watering Dashboard

### Check 7 (`chk_create_plant`)

- Kind: Click-through
- Runs against: real input
- Covers: `r_create_plant`, `el_input_name`, `el_input_room`, `el_input_interval`, `el_input_watered`, `el_submit_plant`

Steps:

Open http://localhost:8000. Click el_new_plant_btn. Type 'Ficus' into el_input_name. Type 'Hallway' into el_input_room. Type '6' into el_input_interval. Type '2025-05-01' into el_input_watered. Click el_submit_plant.

Expected result:

Ficus

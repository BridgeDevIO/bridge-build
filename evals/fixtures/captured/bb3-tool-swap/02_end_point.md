# End point

## The core feature
Track local neighborhood tool lending and returns by checking tools out to preset neighbors with due dates and checking them back in as available.

## Screens

### Tool Library Dashboard
The dashboard displays the primary tool inventory and navigation controls for managing neighborhood tools.

- Tool Inventory Table: Displays the list of tools sorted in ascending order by integer creation ID per `rule_table_order`. For each tool, the table shows the tool name, owner name, condition notes, availability status (`Available` or `Borrowed`), active borrower, return due date, and overdue flag per `rule_status_display` and `rule_overdue_check`. If the tool is available, the borrower and due date columns show `-`. If the tool is borrowed and the system date is strictly greater than the due date, the overdue flag displays `Overdue`; otherwise it displays `No`. For each available tool, an action button labeled "Check Out" is shown. For each borrowed tool, an action button labeled "Mark Returned" is shown.
- "List a New Tool" button: Navigates the browser to the List New Tool screen.
- "Check Out" button: Located on each row for an available tool. Clicking it navigates the browser to the Check Out Tool screen for that specific tool per `rule_checkout_tool` and `rule_prevent_owner_borrow`.
- "Mark Returned" button: Located on each row for a borrowed tool. Clicking it submits a return request for that tool, resetting its status to `Available` and clearing the borrower, checkout date, and due date per `rule_return_tool`, then refreshes the dashboard view with the updated status.

### Check Out Tool
A dedicated screen for lending a specific available tool to a neighbor.

- "Borrower" dropdown: A selection menu listing all neighbor names from the preset neighbor list, excluding the owner of the tool being checked out per `rule_prevent_owner_borrow`. The user selects one borrower from this list.
- "Return Due Date" date input: An input field where the user enters the return due date in `YYYY-MM-DD` format.
- "Confirm Check Out" button: Submits the check-out request. Sets the tool status to `Borrowed`, assigns the selected borrower, records the checkout date as the system date, and records the due date per `rule_checkout_tool`. Upon successful submission, redirects the browser immediately to the Tool Library Dashboard per `rule_submission_redirect`.

### List New Tool
A form screen for registering a new tool into the neighborhood inventory.

- "Tool Name" input: A text input field where the user enters the non-empty name of the tool per `rule_add_tool`.
- "Owner" dropdown: A selection menu listing all preset neighbor names. The user selects the tool owner from this list per `rule_add_tool`.
- "Condition Notes" input: A text input field where the user enters initial notes describing the tool condition per `rule_add_tool`.
- "Add Tool" button: Submits the new tool record. Validates that the total tool count is strictly below 500 records per `rule_capacity_limit`. If the count is 500, displays the error message `Maximum tool limit of 500 reached` and does not add the tool. If valid, creates the tool with status `Available` per `rule_add_tool` and redirects the browser immediately to the Tool Library Dashboard per `rule_submission_redirect`.

## Out of scope
- User authentication, accounts, and password logins
- SMS, email notifications, and automated overdue alerts
- Photo uploads, camera access, and return inspection checklists
- Deposits, rental fees, late penalties, and financial payments
- Interactive neighborhood map views and street search
- Category taxonomy and multi-attribute search filtering

## Product rules

### `rule_status_display`

Each tool displays name, owner, condition, and status ('Available' or 'Borrowed'). If Borrowed, borrower and due date are shown.

- Example 1
  - Input: Tool 'Stud Finder', owner 'Alice', status 'Available'
  - Expected result: Row shows 'Stud Finder', Owner 'Alice', Status 'Available', Borrower '-', Due '-'
- Example 2
  - Input: Tool 'Drill', owner 'Bob', borrower 'Carol', due '2025-05-10'
  - Expected result: Row shows 'Drill', Owner 'Bob', Status 'Borrowed', Borrower 'Carol', Due '2025-05-10'

### `rule_checkout_tool`

Checking out an available tool requires a borrower from neighbor presets and a due date; sets status to Borrowed with today's start date.

- Example 1
  - Input: Checkout tool 'Ladder' to borrower 'Dave' with due date '2025-06-01' on '2025-05-20'
  - Expected result: Status is 'Borrowed', borrower is 'Dave', start date is '2025-05-20', due date is '2025-06-01'

### `rule_return_tool`

Marking a borrowed tool as returned sets status to Available and clears borrower, start date, and due date.

- Example 1
  - Input: Return tool 'Pressure Washer' currently borrowed by 'Alice'
  - Expected result: Status becomes 'Available', borrower is None, start date is None, due date is None

### `rule_overdue_check`

A borrowed tool displays an overdue flag when system date is strictly greater than its return due date.

- Example 1
  - Input: Current date '2025-05-15', tool due date '2025-05-10', status 'Borrowed'
  - Expected result: Overdue flag displays 'Overdue'
- Example 2
  - Input: Current date '2025-05-15', tool due date '2025-05-20', status 'Borrowed'
  - Expected result: Overdue flag displays 'No'

### `rule_add_tool`

Adding a tool requires non-empty name, owner from preset neighbors, and condition notes, creating it with status Available.

- Example 1
  - Input: Name 'Hedge Trimmer', Owner 'Alice', Notes 'Sharp blades, clean cord'
  - Expected result: New record stored with status 'Available' and provided owner and notes

### `rule_capacity_limit`

The inventory rejects adding new tools when total tool count reaches exactly 500 records.

- Example 1
  - Input: Current count 500, attempt to add tool 'Mower'
  - Expected result: Error message 'Maximum tool limit of 500 reached' and tool is not added

### `rule_table_order`

Tools displayed in the dashboard inventory table are sorted in ascending order by their integer creation ID.

- Example 1
  - Input: Tools in database with IDs 3 ('Ladder'), 1 ('Stud Finder'), 2 ('Drill')
  - Expected result: Table displays rows in order: ID 1 ('Stud Finder'), ID 2 ('Drill'), ID 3 ('Ladder')

### `rule_prevent_owner_borrow`

A tool's owner cannot borrow their own tool; the checkout borrower dropdown excludes the tool's owner name.

- Example 1
  - Input: Checkout screen opened for tool 'Drill' owned by 'Bob Chen' with neighbor presets Alice, Bob, Carol
  - Expected result: Borrower dropdown contains only 'Alice Martin' and 'Carol Davis'

### `rule_submission_redirect`

Submitting a valid tool addition or tool checkout redirects the browser immediately to the dashboard.

- Example 1
  - Input: Successful POST request to checkout or add tool form
  - Expected result: HTTP 302 redirect response directing browser to location '/'

## Stand-ins

### `standin_neighbor_presets`

- Replaces: User registration, authentication, and external member directories
- Replaced with: A static JSON configuration file containing sample neighbor names
- Must return: ['Alice Martin', 'Bob Chen', 'Carol Davis', 'Dave Evans']
- Used by checks: `check_dashboard_display`, `check_add_tool`, `check_checkout_owner_prevented`, `check_checkout_confirm`

### `standin_current_date`

- Replaces: Real-time clock synchronization for loan status and overdue evaluation
- Replaced with: A fixed reference date of 2025-05-15 loaded at server initialization
- Must return: '2025-05-15'
- Used by checks: `check_dashboard_display`, `check_checkout_confirm`

## Sample data

### initial_data.json

Format: json

```
{"reference_date": "2025-05-15", "neighbors": ["Alice Martin", "Bob Chen", "Carol Davis", "Dave Evans"], "tools": [{"id": 1, "name": "Stud Finder", "owner": "Alice Martin", "condition": "Good condition, working battery", "status": "Available", "borrower": null, "start_date": null, "due_date": null}, {"id": 2, "name": "Drill", "owner": "Bob Chen", "condition": "Cordless with charger", "status": "Borrowed", "borrower": "Carol Davis", "start_date": "2025-05-01", "due_date": "2025-05-10"}, {"id": 3, "name": "Ladder", "owner": "Carol Davis", "condition": "16ft aluminum extension", "status": "Available", "borrower": null, "start_date": null, "due_date": null}, {"id": 4, "name": "Pressure Washer", "owner": "Dave Evans", "condition": "Electric 2000 PSI", "status": "Borrowed", "borrower": "Alice Martin", "start_date": "2025-05-08", "due_date": "2025-05-20"}]}
```
# End point

## The core feature

Track houseplant watering schedules with automatic due date recalculation, room filtering, and one-click 'Watered Today' updates.

## Screens

### Houseplant Watering Dashboard

The dashboard displays plant care schedules and controls for filtering and adding plants.

- "Filter by Room": A select dropdown containing "All Rooms" and every distinct room location present in storage. Selecting an option filters the plant cards shown in "Plant Care List" to plants in that room, or shows all rooms when "All Rooms" is selected, per `r_filter_plants`.
- "Filter by Status": A select dropdown containing "All", "Overdue", "Due Today", and "Upcoming". Selecting an option filters the plant cards shown in "Plant Care List" to plants matching that status category, or shows all statuses when "All" is selected, per `r_filter_plants`.
- "Plant Care List": Displays plant cards sorted by urgency per `r_sort_order` (Overdue first with most overdue first, then Due Today, then Upcoming with nearest due first). Each card displays the plant name, room location, watering interval in days, calculated status badge ("Overdue", "Due Today", or "Upcoming"), days count relative to today calculated per `r_due_calc`, and the "Watered Today" button.
- "Watered Today": A button on each plant card. Clicking it sets that plant's last watered date to today's date, recalculates its schedule, saves the update per `r_water_action`, and updates the card display and sorting in place.
- "Add Plant": A button. Clicking it navigates the browser view to the "Add Houseplant" screen per `r_nav_add`.

### Add Houseplant

A form screen for creating a new plant record.

- "Plant Name": A text input field for entering the plant species or nickname between 1 and 100 characters per `r_validate_plant`.
- "Room Location": A text input field for entering the room location between 1 and 100 characters per `r_validate_plant`.
- "Watering Interval (Days)": An integer number input field specifying the watering interval in days, with a minimum value of 1 per `r_validate_plant`.
- "Last Watered Date": A date selector input field capturing a date formatted as YYYY-MM-DD per `r_validate_plant`.
- "Save Plant": A button. Clicking it validates the inputs per `r_validate_plant`. If validation fails, error messages display next to the invalid fields and the user remains on the screen. If validation succeeds, the plant is assigned a unique UUID, appended to storage, and the browser redirects to the "Houseplant Watering Dashboard" screen per `r_create_plant`.
- "Cancel": A button. Clicking it abandons all input without saving and returns the browser view to the "Houseplant Watering Dashboard" screen per `r_nav_cancel`.

## Out of scope

- Fertilizing schedules and tracking
- Disease, pest, and health diagnosis
- Push notifications or email reminders
- Photo uploads and image storage
- User authentication or cloud multi-user synchronization
- Hardware soil moisture sensor integration

## Product rules

### `r_seed_plants`

If storage file is absent on startup, initialize with 3 seed plants (Monstera, Snake Plant, Pothos) and write to JSON.

- Example 1
  - Input: Cold start with missing plants.json
  - Expected result: plants.json created containing Monstera, Snake Plant, and Pothos records.

### `r_due_calc`

Calculate next due date by adding interval days to last watered date; determine status and signed diff against today.

- Example 1
  - Input: Today=2025-05-10, last=2025-05-01, interval=7
  - Expected result: due=2025-05-08, status='Overdue', days=-2
- Example 2
  - Input: Today=2025-05-10, last=2025-05-03, interval=7
  - Expected result: due=2025-05-10, status='Due Today', days=0
- Example 3
  - Input: Today=2025-05-10, last=2025-05-06, interval=7
  - Expected result: due=2025-05-13, status='Upcoming', days=3

### `r_sort_order`

Sort plants in strict priority order: Overdue first (most overdue first), then Due Today, then Upcoming (nearest due first).

- Example 1
  - Input: List with days [-3, 2, 0, -1]
  - Expected result: Ordered list with days: -3, -1, 0, 2

### `r_water_action`

Clicking Watered Today sets the plant's last_watered date to today's date and immediately recalculates due date.

- Example 1
  - Input: Plant Monstera interval=7 watered on Today=2025-05-10
  - Expected result: last_watered updated to 2025-05-10, next due set to 2025-05-17, status becomes 'Upcoming'

### `r_filter_plants`

Filter displayed plants by exact matching room and status category; show all records if set to 'All'.

- Example 1
  - Input: Room filter 'Living Room', Status filter 'Overdue'
  - Expected result: Display only plants in Living Room with status 'Overdue'

### `r_validate_plant`

Validate new plant: name and room 1-100 chars, interval integer >= 1, date YYYY-MM-DD, total count < 500.

- Example 1
  - Input: name='Ficus', room='Office', interval=5, date='2025-05-01', count=3
  - Expected result: Validation passes
- Example 2
  - Input: name='', room='Office', interval=0, date='invalid', count=500
  - Expected result: Validation fails with specific field errors

### `r_create_plant`

Valid plant creation assigns a unique UUID, appends to JSON database, and navigates to dashboard.

- Example 1
  - Input: Submit valid Ficus form
  - Expected result: Record appended to plants.json; redirects to dashboard showing Ficus

### `r_nav_add`

Clicking 'Add Plant' on dashboard loads the add_plant screen view.

- Example 1
  - Input: Click 'Add Plant' button
  - Expected result: Browser displays add_plant screen form

### `r_nav_cancel`

Clicking 'Cancel' on add_plant screen returns browser view to dashboard without mutating data.

- Example 1
  - Input: Click 'Cancel' button on add_plant screen
  - Expected result: Browser displays dashboard screen with unchanged plant list

## Stand-ins

Nothing in the alpha is faked: the record declares no stand-in, so every rule works for real.

## Sample data

### plants.json

Format: json

```
[
  {
    "id": "11111111-1111-4111-8111-111111111111",
    "name": "Monstera",
    "room": "Living Room",
    "interval_days": 7,
    "last_watered": "2025-05-01"
  },
  {
    "id": "22222222-2222-4222-8222-222222222222",
    "name": "Snake Plant",
    "room": "Bedroom",
    "interval_days": 14,
    "last_watered": "2025-04-26"
  },
  {
    "id": "33333333-3333-4333-8333-333333333333",
    "name": "Pothos",
    "room": "Office",
    "interval_days": 5,
    "last_watered": "2025-05-06"
  }
]
```
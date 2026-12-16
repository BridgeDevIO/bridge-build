# Open questions

## Open decisions

Ask the user all of these in one message. For any the user leaves unanswered, take the default.

### Question 1 (`q_future_dates`)

Should the add plant form permit last watered dates set in the future?

- Default, if the user leaves it unanswered: Disallow future dates; the last watered date must be less than or equal to the current system date.
- What changes with the answer: r_validate_plant

### Question 2 (`q_delete_plant`)

Should users be able to remove an existing houseplant from the dashboard?

- Default, if the user leaves it unanswered: Do not support plant deletion in this alpha release.
- What changes with the answer: dashboard

### Question 3 (`gap1`)

How should plants with the same due date urgency be ordered in the list?

- Default, if the user leaves it unanswered: Break ties by sorting alphabetically ascending by plant name.
- What changes with the answer: product rules

### Question 4 (`gap2`)

Which room options should appear in the room filter dropdown and how should they be ordered?

- Default, if the user leaves it unanswered: Show 'All Rooms' first, followed by unique room names found in the saved plants sorted alphabetically.
- What changes with the answer: product rules

### Question 5 (`gap3`)

What should the UI display when plant creation validation fails?

- Default, if the user leaves it unanswered: Re-display the add plant form preserving entered field values and displaying field-specific validation error messages.
- What changes with the answer: product rules

### Question 6 (`gap4`)

What should the dashboard display when no plants match the current room or status filters?

- Default, if the user leaves it unanswered: Display a clear empty state message reading 'No plants match the selected filters'.
- What changes with the answer: product rules

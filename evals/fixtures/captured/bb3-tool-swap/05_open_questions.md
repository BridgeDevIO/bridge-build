# Open questions

## Open decisions

Ask the user all of these in one message. For any the user leaves unanswered, take the default.

### Question 1 (`q_date_source`)

Should current date use real system clock instead of a fixed reference date?

- Default, if the user leaves it unanswered: Fixed reference date of 2025-05-15 loaded from initial configuration.
- What changes with the answer: standin_current_date

### Question 2 (`q_due_date_past`)

Should checkouts allow due dates that are on or before the current reference date?

- Default, if the user leaves it unanswered: Checkout permits any selected date string without enforcing a future date validation check.
- What changes with the answer: rule_checkout_tool

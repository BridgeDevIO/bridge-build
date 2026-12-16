# Open questions

## Open decisions

Ask the user all of these in one message. For any the user leaves unanswered, take the default.

### Question 1 (`q_tie_breaker_settle`)

When multiple participants have identical debt or credit amounts, how should ties be broken in the greedy settlement algorithm?

- Default, if the user leaves it unanswered: Break ties alphabetically by participant name to ensure fully deterministic transfer pairing.
- What changes with the answer: rule_greedy_settle

### Question 2 (`q_max_participants`)

Should creating more than 10 participants trigger a validation rejection?

- Default, if the user leaves it unanswered: Enforce a strict maximum limit of 10 participants per trip, returning a 400 error if exceeded.
- What changes with the answer: screen_dashboard

### Question 3 (`gap1`)

How should the system handle split specifications that list participant names not registered in the trip?

- Default, if the user leaves it unanswered: Reject the expense if any participant specified in the split is not an existing registered trip participant.
- What changes with the answer: product rules

### Question 4 (`gap2`)

What validation rules apply to the expense description field regarding emptiness and maximum length?

- Default, if the user leaves it unanswered: Require a non-empty description with a maximum length of 100 characters.
- What changes with the answer: product rules

### Question 5 (`gap3`)

How should invalid split specification formats or unrecognized split modes be handled upon submission?

- Default, if the user leaves it unanswered: Reject the split specification and display an error message detailing the required syntax.
- What changes with the answer: product rules

### Question 6 (`gap4`)

In what order should expenses be listed in the dashboard expense table?

- Default, if the user leaves it unanswered: Order expenses chronologically by creation ID descending so the most recently added expense appears at the top.
- What changes with the answer: product rules

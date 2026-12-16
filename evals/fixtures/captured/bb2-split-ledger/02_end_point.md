# End point

## The core feature

Logs shared trip expenses with penny-accurate splitting rules and calculates exact simplified who-pays-whom debt settlements locally.

## Screens

### Trip Dashboard and Settlements

The screen contains:
- Trip Overview & Balances: Displays the participant list and each person's net balance in dollars and cents per `rule_net_balance`.
- Simplified Debt Settlements: Renders exact greedy transfer pairs showing who pays whom and the transfer amount per `rule_greedy_settle`.
- Logged Expenses: Lists logged expenses showing description, payer, amount, and split mode per `rule_seed_trip`.
- Add Expense button: Navigates to the Log Expense screen.
- Reset to Sample Trip button: Restores the seeded 3-person weekend trip data per `rule_seed_trip` and refreshes the Trip Dashboard and Settlements screen.

### Log Expense

The screen contains:
- Description input: Accepts text description of the expense.
- Payer Name input: Accepts the participant name who paid the amount per `rule_validate_payer`.
- Total Amount ($) input: Accepts positive decimal dollar amount converted to integer cents per `rule_amount_cents`.
- Split Specification input: Accepts split mode ('equal: Alice,Bob' or 'percent: Alice=60,Bob=40') per `rule_split_equal` and `rule_split_percent`.
- Save Expense button: Validates input and records the expense, returning to the Trip Dashboard and Settlements screen.
- Cancel button: Aborts expense entry and returns to the Trip Dashboard and Settlements screen.

## Out of scope

- Multi-currency conversion or foreign exchange rate fetching.
- User authentication, sessions, and multi-user login.
- Receipt photo upload, OCR scanning, and document parsing.
- Direct payment gateway integration or bank wire execution.
- Push notifications, email reminders, and SMS alerts.
- Real-time multi-device cloud synchronization.

## Product rules

### `rule_seed_trip`

Database initializes with 3 participants (Alice, Bob, Cara) and seeded trip expenses totaling balanced positive amounts.

- Example 1
  - Input: Initialize database
  - Expected result: Participants Alice, Bob, Cara created; seeded sample trip expenses loaded.

### `rule_validate_payer`

Payer must match an existing trip participant name; unknown or empty names are rejected.

- Example 1
  - Input: Payer: 'Dave'
  - Expected result: Error: Payer 'Dave' is not a registered participant.
- Example 2
  - Input: Payer: ''
  - Expected result: Error: Payer name cannot be empty.

### `rule_amount_cents`

Expense dollar amounts are validated as strictly greater than 0.00 and converted to integer cents.

- Example 1
  - Input: Amount: 10.50
  - Expected result: Stored as 1050 cents.
- Example 2
  - Input: Amount: 0.00
  - Expected result: Error: Expense amount must be greater than zero.

### `rule_split_equal`

Equal split divides total cents equally among selected participants; remainder cents are allocated one by one alphabetically.

- Example 1
  - Input: 1000 cents split equally among Cara, Alice, Bob
  - Expected result: Alice: 334 cents, Bob: 333 cents, Cara: 333 cents.

### `rule_split_percent`

Custom percentage split requires percentages across selected participants to sum to exactly 100; remainder cents allocate alphabetically.

- Example 1
  - Input: 1000 cents split Bob=60%, Alice=40%
  - Expected result: Alice: 400 cents, Bob: 600 cents.
- Example 2
  - Input: 1000 cents split Bob=50%, Alice=40%
  - Expected result: Error: Percentages must sum to exactly 100%.

### `rule_net_balance`

Participant net balance equals total cents paid minus total cents owed across all expenses; net balances across all members sum to zero.

- Example 1
  - Input: Alice paid 1000 cents, owes 334 cents
  - Expected result: Alice net balance: +666 cents.

### `rule_greedy_settle`

Simplifies debts greedily: repeatedly pair max debtor with max creditor for min(|debt|, credit), omitting zero balances until settled.

- Example 1
  - Input: Balances: Alice +666, Bob -333, Cara -333
  - Expected result: Transfers: Bob pays Alice $3.33; Cara pays Alice $3.33.

## Stand-ins

Nothing in the alpha is faked: the record declares no stand-in, so every rule works for real.

## Sample data

### seed_trip.json

Format: json

```
{"trip_name":"Cabin Weekend","participants":["Alice","Bob","Cara"],"expenses":[{"id":1,"description":"Groceries","payer":"Alice","amount_cents":1000,"split_mode":"equal","shares":{"Alice":334,"Bob":333,"Cara":333}},{"id":2,"description":"Gasoline","payer":"Bob","amount_cents":4500,"split_mode":"equal","shares":{"Alice":1500,"Bob":1500,"Cara":1500}},{"id":3,"description":"Cabin Rental Deposit","payer":"Cara","amount_cents":9000,"split_mode":"percent","shares":{"Alice":3600,"Bob":2700,"Cara":2700}}]}
```
# RetainerMeter — Product Requirements Document (PRD)

## 1. Executive Summary
Solo consultants and small studios sell monthly hour retainers (e.g., 20 hours/month at \$150/hr), yet only realize they burned past the retainer cap at the end of the month when writing the invoice. **RetainerMeter** is a lightweight local web dashboard for logging billable work sessions against client retainers and spotting overages in real time.

## 2. Target Audience
Independent freelancers and boutique agencies managing 2–10 active retainer clients on a single machine.

## 3. Functional Requirements (Mixed Priority)
### Core Retainer Tracking (Must Have)
- Maintain a list of clients, each with a client name, monthly retainer hours cap (e.g., `20.0`), hourly rate in USD, and overage hourly rate (TBD: same as base rate or 1.25x?).
- Log time entries against a client: date, duration in hours (e.g., `1.5`), and a short description.
- Automatically calculate for every client:
  - `logged_hours` (sum of logged entry durations, rounded to 2 decimals)
  - `remaining_hours` (`max(0, cap - logged_hours)`)
  - `overage_hours` (`max(0, logged_hours - cap)`)
  - `overage_amount_usd` (`overage_hours * overage_rate`, exact to the cent)
  - `utilization_pct` (`round((logged_hours / cap) * 100, 1)`)
  - Status badge: `On Track` (<80%), `Warning` (80%–100%), or `Over Retainer` (>100%).
- When a client crosses 80% or 100% utilization, trigger a client alert notification (in production this would post to Slack or send an email via SendGrid — for the local alpha, use a deterministic local alert log stand-in).

### Future / Expansion Ideas (Nice to Have / V2)
- Multi-user team logins with Google OAuth and role-based permissions.
- Automatic Stripe invoice generation and ACH payment links.
- Real Slack workspace bot + SendGrid transactional email delivery.
- Chrome extension timer and native iOS companion app.
- Exportable branded PDF monthly client statements.

## 4. Technical Notes & Open Questions
- Use Python with Flask or FastAPI (or similar lightweight framework) serving locally on localhost, storing data in a local JSON or SQLite file.
- Seed with realistic demo clients (one On Track, one Warning, one Over Retainer) so the dashboard isn't empty on first launch.
- Open question: Should logging `0` or negative hours be rejected with HTTP 400?
- Open question: Should deleting a time entry immediately recalculate utilization and clear/update the client status badge?
- [NEEDS CLARIFICATION: Confirm whether retainer totals reset per calendar month or cover all logged entries in the local alpha]

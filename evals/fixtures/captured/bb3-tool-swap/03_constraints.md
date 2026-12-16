# Constraints

## Language

Write the whole alpha in Python 3.11 or newer. Create a virtual environment in `.venv` inside the project folder, and keep the dependencies in `requirements.txt`.

## Packages

Install exactly these packages, at exactly these versions, into the virtual environment in `.venv`, and list them in `requirements.txt`:

- `flask==3.1.3`
- `playwright==1.66.0` (the test tool for the click-through checks)

Use no package that is not listed here. Installing the listed packages, and the test browser once, is allowed.

## Local only

- The alpha runs on the user's own computer and nowhere else.
- No hosted back end. No accounts and no sign-in. No deployment.
- No network calls at run time, except the ones this plan names. This plan names none unless `02_end_point.md` states one.
- Data is stored in files inside the project folder.

## How the alpha shows its screens

The program itself serves the page on localhost, at http://localhost:8000, and the user opens it in a browser. Build the pages from HTML and CSS templates stored inside the project. Use JavaScript only as small inline scripts, where a screen cannot work without it. Use no JavaScript framework and no Node toolchain.

## How click-through checks run

Use Playwright for Python driving headless Chromium. Installing the browser once with `playwright install chromium` is allowed.
Every click-through check in `04_review_checks.md` runs this way, and you may run each one as often as you need.

## Licence

Do not copy code, text or images from other products.

## Out of scope

- User authentication, accounts, and password logins
- SMS, email notifications, and automated overdue alerts
- Photo uploads, camera access, and return inspection checklists
- Deposits, rental fees, late penalties, and financial payments
- Interactive neighborhood map views and street search
- Category taxonomy and multi-attribute search filtering

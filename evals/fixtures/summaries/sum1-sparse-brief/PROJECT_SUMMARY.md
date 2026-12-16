# Pantry Pulse — Project Summary

## The Problem
Home cooks constantly forget what is sitting in the back of the fridge and end up throwing away spoiled produce, dairy, and leftovers every week.

## What We Want to Build
A dead-simple local web app called **Pantry Pulse** where I can add pantry/fridge items with a name, category (produce, dairy, pantry, leftovers), quantity, and expiration date. The home screen should immediately highlight what is already expired and what is expiring soon so I know what to cook tonight.

## Core Behaviors
- Add a new item with name, category, quantity, and expiration date.
- Mark an item as "Used" or delete it when finished.
- Show status badges (Fresh, Expiring Soon, Expired) sorted so the most urgent items appear at the top.
- Exact threshold for "Expiring Soon" is TBD (maybe 3 days?).

## Tech & Extras
- Pick a lightweight local web stack (Python or Node or similar — whatever runs cleanly on localhost).
- Nice to have: barcode scanning from phone camera, recipe suggestions powered by an LLM, and weekly grocery delivery export.

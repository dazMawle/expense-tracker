# Expense Tracker CLI

## Goal

A simple Node.js CLI for tracking personal expenses locally.

## Commands

- `node src/cli.js add <amount> --category <cat> [--note "text"] [--date YYYY-MM-DD]`
- `node src/cli.js list [--category <cat>] [--month YYYY-MM]`
- `node src/cli.js summary [--month YYYY-MM]`

## Requirements

- Data stored in `data/expenses.json` as an array of objects
- Each expense: { id, amount, category, note, date }
- Amount must be a positive number
- Default date = today
- Summary shows total + breakdown by category
- Use ES modules
- Basic input validation and friendly error messages (use chalk for colors)
- At least a few unit tests for the core logic (expense creation + summary)

## Tech

- commander for CLI
- chalk for output
- jest for tests
- No database, no external APIs

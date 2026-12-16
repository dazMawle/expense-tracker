# Expense Tracker

A local command-line tracker for personal expenses. Records are stored in `data/expenses.json` on your machine. That file is not committed. The first `add` creates it.

## Installation

Requires Node.js 22 or newer.

```bash
npm install
```

## Usage

```bash
node src/cli.js add 12.50 --category food --note "lunch" --date 2026-11-01
node src/cli.js add 4.50 --category food
node src/cli.js list
node src/cli.js list --category food --month 2026-11
node src/cli.js summary
node src/cli.js summary --month 2026-11
```

`add` takes a positive amount and `--category`. `--note` is optional. `--date` uses `YYYY-MM-DD` and defaults to today.

`list` prints each saved expense. Filter with `--category` and `--month YYYY-MM`.

`summary` prints the total and the amount spent in each category. `--month YYYY-MM` limits that report to one month.

Run the tests with:

```bash
npm test
```

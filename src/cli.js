#!/usr/bin/env node

import { Command } from "commander";
import chalk from "chalk";
import { createExpense } from "./expense.js";
import { loadExpenses, saveExpenses } from "./storage.js";
import { summarize } from "./summary.js";

const MONTH_PATTERN = /^\d{4}-\d{2}$/;

function money(amount) {
	return chalk.cyan(`£${Number(amount).toFixed(2)}`);
}

function reportError(error) {
	const message = error instanceof Error ? error.message : "Something went wrong.";
	console.error(chalk.red(message));
	process.exitCode = 1;
}

async function run(task) {
	try {
		await task();
	} catch (error) {
		reportError(error);
	}
}

function requireMonth(month) {
	if (month !== undefined && !MONTH_PATTERN.test(month)) {
		throw new Error("Month must be MM-YYYY.");
	}
}

const program = new Command();

program
	.name("expense")
	.description("Track personal expenses locally")
	.version("1.0.0")
	.configureOutput({
		outputError: (str, write) => write(chalk.red(str)),
	});

program
	.command("add")
	.description("Add an expense")
	.argument("<amount>", "amount spent, as a positive number")
	.requiredOption("-c, --category <cat>", "expense category")
	.option("-n, --note <text>", "optional note")
	.option("-d, --date <date>", "expense date in DD-MM-YYYY (defaults to today)")
	.action((amount, options) =>
		run(async () => {
			const expense = createExpense({
				amount,
				category: options.category,
				note: options.note,
				date: options.date,
			});
			const expenses = await loadExpenses();
			expenses.push(expense);
			await saveExpenses(expenses);

			const note = expense.note ? chalk.dim(` — ${expense.note}`) : "";
			console.log(`${chalk.green("Added")} ${money(expense.amount)} ${chalk.bold(expense.category)} ${chalk.dim(expense.date)}${note}`);
		}),
	);

program
	.command("list")
	.description("List expenses")
	.option("-c, --category <cat>", "only show this category")
	.option("-m, --month <month>", "only show YYYY-MM")
	.action((options) =>
		run(async () => {
			requireMonth(options.month);
			const category = typeof options.category === "string" ? options.category.trim() : undefined;
			if (options.category !== undefined && category === "") {
				throw new Error("Category is required.");
			}

			const expenses = await loadExpenses();
			const selected = expenses
				.filter((expense) => {
					if (category && String(expense.category).toLowerCase() !== category.toLowerCase()) {
						return false;
					}
					if (options.month && !String(expense.date).startsWith(`${options.month}-`)) {
						return false;
					}
					return true;
				})
				.sort((a, b) => a.date.localeCompare(b.date) || a.category.localeCompare(b.category));

			if (selected.length === 0) {
				console.log(chalk.yellow("No expenses found."));
				return;
			}

			for (const expense of selected) {
				const note = expense.note ? chalk.italic.red(`  (${expense.note})`) : "";
				console.log(`${chalk.underline.dim(expense.date)}  ${money(expense.amount)}  ${chalk.bold(expense.category)}${note}`);
			}
		}),
	);

program
	.command("summary")
	.description("Show the total and a breakdown by category")
	.option("-m, --month <month>", "limit to YYYY-MM")
	.action((options) =>
		run(async () => {
			const expenses = await loadExpenses();
			const result = summarize(expenses, options.month === undefined ? {} : { month: options.month });
			const label = options.month ? `Summary for ${options.month}` : "Summary";
			const noun = result.count === 1 ? "expense" : "expenses";

			console.log("\n");
			console.log(chalk.bold.underline(label), "\n");
			console.log(`${chalk.bold.underline("Expense Total: ")}  ${money(result.total)}  ${chalk.dim(`(${result.count} ${noun})`)}`);

			const rows = Object.entries(result.byCategory).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
			if (rows.length === 0) {
				console.log(chalk.yellow("No expenses found."));
				return;
			}

			console.log("");
			for (const [category, amount] of rows) {
				console.log(`*  ${chalk.bold(category)}  ${money(amount)} \n`);
			}
		}),
	);

await program.parseAsync(process.argv);

const MONTH_PATTERN = /^\d{2}-\d{4}$/;

function toPence(amount) {
	return Math.round(amount * 100);
}

function fromPence(cents) {
	return cents / 100;
}

/**
 * Total the expenses and group the amounts by category.
 * Pass `{ month: 'YYYY-MM' }` to limit the result to that month.
 */
export function summarize(expenses, { month } = {}) {
	if (!Array.isArray(expenses)) {
		throw new Error("Expenses must be an array.");
	}

	if (month !== undefined && !MONTH_PATTERN.test(month)) {
		throw new Error("Month must be MM-YYYY.");
	}

	const selected = month === undefined ? expenses : expenses.filter((expense) => typeof expense?.date === "string" && expense.date.startsWith(`${month}-`));

	const penceByCategory = {};
	let totalPence = 0;

	for (const expense of selected) {
		const amount = Number(expense?.amount);
		if (!Number.isFinite(amount)) {
			throw new Error("Every expense needs a numeric amount.");
		}

		const pence = toPence(amount);
		const category = expense.category ?? "uncategorized";
		totalPence += pence;
		penceByCategory[category] = (penceByCategory[category] ?? 0) + pence;
	}

	const byCategory = {};
	for (const [category, pence] of Object.entries(penceByCategory)) {
		byCategory[category] = fromPence(pence);
	}

	return {
		total: fromPence(totalCents),
		count: selected.length,
		byCategory,
	};
}

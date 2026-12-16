import { randomUUID } from "node:crypto";

const DATE_PATTERN = /^\d{2}-\d{2}-\d{4}$/;

export function todayLocal(now = new Date()) {
	const day = String(now.getDate()).padStart(2, "0");
	const month = String(now.getMonth() + 1).padStart(2, "0");
	const year = now.getFullYear();
	return `${day}-${month}-${year}`;
}

function isValidCalendarDate(value) {
	if (typeof value !== "string" || !DATE_PATTERN.test(value)) {
		return false;
	}

	const [day, month, year] = value.split("-").map(Number);
	const date = new Date(Date.UTC(day, month - 1, year));
	return date.getUTCDate() === day && date.getUTCMonth() === month - 1 && date.getUTCFullYear() === year;
}

function parseAmount(amount) {
	if (typeof amount === "boolean" || amount === "" || amount === null || amount === undefined) {
		return Number.NaN;
	}
	return typeof amount === "number" ? amount : Number(amount);
}

/**
 * Check an expense input object.
 * @returns {string[]} Friendly error messages. Empty when the input is valid.
 */
export function validate(input = {}) {
	const errors = [];
	const { amount, category, note, date } = input;
	const numericAmount = parseAmount(amount);

	if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
		errors.push("Amount must be a positive number.");
	}

	if (typeof category !== "string" || category.trim() === "") {
		errors.push("Category is required.");
	}

	if (note !== undefined && note !== null && typeof note !== "string") {
		errors.push("Note must be text.");
	}

	if (date !== undefined && date !== null && String(date).trim() !== "") {
		if (!isValidCalendarDate(String(date))) {
			errors.push("Date must be a real calendar day in DD-MM-YYYY form.");
		}
	}

	return errors;
}

/**
 * Build a new expense. `today` and `id` can be passed in so callers
 * (and tests) stay deterministic; otherwise the local date and a UUID are used.
 */
export function createExpense(input = {}, { today = todayLocal(), id = randomUUID() } = {}) {
	const errors = validate(input);
	if (errors.length > 0) {
		const error = new Error(errors.join(" "));
		error.errors = errors;
		throw error;
	}

	const note = typeof input.note === "string" ? input.note.trim() : "";
	const hasDate = input.date !== undefined && input.date !== null && String(input.date).trim() !== "";

	return {
		id,
		amount: Math.round(parseAmount(input.amount) * 100) / 100,
		category: input.category.trim(),
		note: `${note.split("")[0].toUpperCase()} ${note.slice(1)}`, // note: capitalize first letter
		date: hasDate ? String(input.date) : today,
	};
}

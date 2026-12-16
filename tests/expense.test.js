import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createExpense, validate } from '../src/expense.js';
import { summarize } from '../src/summary.js';
import { loadExpenses, saveExpenses } from '../src/storage.js';

const fixed = { id: 'exp-1', today: '2026-11-25' };

describe('createExpense validation', () => {
  test.each([
    [1, 1],
    [12.5, 12.5],
    ['8', 8],
    ['10.005', 10.01],
    [0.1 + 0.2, 0.3],
  ])('accepts a positive amount %p', (amount, stored) => {
    expect(validate({ amount, category: 'food' })).toEqual([]);

    expect(createExpense({ amount, category: 'food', date: '2026-11-01' }, fixed)).toMatchObject({
      amount: stored,
      category: 'food',
      date: '2026-11-01',
    });
  });

  test.each([0, -3, '0', '-2.5', 'abc', '', null, undefined, Number.NaN, Number.POSITIVE_INFINITY])(
    'rejects a non-positive amount %p',
    (amount) => {
      expect(validate({ amount, category: 'food' })).toContain('Amount must be a positive number.');
      expect(() => createExpense({ amount, category: 'food' }, fixed)).toThrow(
        /Amount must be a positive number/,
      );
    },
  );

  test('creates an expense with the given fields', () => {
    const expense = createExpense(
      {
        amount: 12.5,
        category: ' food ',
        note: ' lunch ',
        date: '2026-11-01',
      },
      fixed,
    );

    expect(expense).toEqual({
      id: 'exp-1',
      amount: 12.5,
      category: 'food',
      note: 'lunch',
      date: '2026-11-01',
    });
  });

  test('defaults the date to today and the note to an empty string', () => {
    expect(createExpense({ amount: '8', category: 'transit' }, { id: 'exp-2', today: '2026-11-25' })).toEqual({
      id: 'exp-2',
      amount: 8,
      category: 'transit',
      note: '',
      date: '2026-11-25',
    });
  });

  test('rejects a blank category', () => {
    expect(validate({ amount: 5, category: '   ' })).toContain('Category is required.');
    expect(() => createExpense({ amount: 5, category: '   ' }, fixed)).toThrow(/Category is required/);
  });
});

describe('summarize', () => {
  const expenses = [
    { id: '1', amount: 10, category: 'food', note: '', date: '2026-11-01' },
    { id: '2', amount: 4.5, category: 'food', note: '', date: '2026-11-02' },
    { id: '3', amount: 20, category: 'rent', note: '', date: '2026-10-01' },
  ];

  test('totals every expense and breaks the amounts down by category', () => {
    expect(summarize(expenses)).toEqual({
      total: 34.5,
      count: 3,
      byCategory: { food: 14.5, rent: 20 },
    });
  });

  test('limits the total and the breakdown to one month', () => {
    expect(summarize(expenses, { month: '2026-11' })).toEqual({
      total: 14.5,
      count: 2,
      byCategory: { food: 14.5 },
    });
  });

  test('returns a zero total when nothing matches', () => {
    expect(summarize(expenses, { month: '2026-01' })).toEqual({
      total: 0,
      count: 0,
      byCategory: {},
    });
  });

  test('rejects a month that is not YYYY-MM', () => {
    expect(() => summarize(expenses, { month: 'November' })).toThrow(/YYYY-MM/);
  });
});

describe('storage', () => {
  let directory;

  beforeEach(async () => {
    directory = await mkdtemp(path.join(tmpdir(), 'expense-tracker-'));
  });

  afterEach(async () => {
    await rm(directory, { recursive: true, force: true });
  });

  test('saves expenses to a temporary file and summarizes what it loads back', async () => {
    const filePath = path.join(directory, 'data', 'expenses.json');
    const expenses = [
      createExpense(
        { amount: 10, category: ' food ', note: ' lunch ', date: '2026-11-01' },
        { id: '1', today: '2026-11-25' },
      ),
      createExpense({ amount: '4.50', category: 'food', date: '2026-11-02' }, { id: '2', today: '2026-11-25' }),
      createExpense({ amount: 20, category: 'rent', date: '2026-10-01' }, { id: '3', today: '2026-11-25' }),
    ];

    await saveExpenses(expenses, filePath);

    const loaded = await loadExpenses(filePath);
    expect(loaded).toEqual(expenses);
    expect(summarize(loaded)).toEqual({
      total: 34.5,
      count: 3,
      byCategory: { food: 14.5, rent: 20 },
    });
    expect(summarize(loaded, { month: '2026-11' })).toEqual({
      total: 14.5,
      count: 2,
      byCategory: { food: 14.5 },
    });
  });

  test('loads an empty list when the file is missing or blank', async () => {
    const missing = path.join(directory, 'missing.json');
    const blank = path.join(directory, 'blank.json');
    await writeFile(blank, ' \n');

    expect(await loadExpenses(missing)).toEqual([]);
    expect(await loadExpenses(blank)).toEqual([]);
    expect(summarize(await loadExpenses(missing))).toEqual({
      total: 0,
      count: 0,
      byCategory: {},
    });
  });

  test('reports a file that is not a JSON array', async () => {
    const invalid = path.join(directory, 'invalid.json');
    const objectFile = path.join(directory, 'object.json');
    await writeFile(invalid, '{');
    await writeFile(objectFile, '{"amount": 1}\n');

    await expect(loadExpenses(invalid)).rejects.toThrow(/not valid JSON/);
    await expect(loadExpenses(objectFile)).rejects.toThrow(/JSON array/);
    await expect(saveExpenses({ amount: 1 }, path.join(directory, 'nope.json'))).rejects.toThrow(
      /must be an array/,
    );
  });
});

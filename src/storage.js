import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

export const DEFAULT_DATA_PATH = path.resolve('data', 'expenses.json');

export async function loadExpenses(filePath = DEFAULT_DATA_PATH) {
  let raw;
  try {
    raw = await readFile(filePath, 'utf8');
  } catch (error) {
    if (error?.code === 'ENOENT') {
      return [];
    }
    throw error;
  }

  if (raw.trim() === '') {
    return [];
  }

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error(`Could not read expenses from ${filePath}. The file is not valid JSON.`);
  }

  if (!Array.isArray(parsed)) {
    throw new Error(`Could not read expenses from ${filePath}. Expected a JSON array.`);
  }

  return parsed;
}

export async function saveExpenses(expenses, filePath = DEFAULT_DATA_PATH) {
  if (!Array.isArray(expenses)) {
    throw new Error('Expenses must be an array.');
  }

  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, `${JSON.stringify(expenses, null, 2)}\n`, 'utf8');
}

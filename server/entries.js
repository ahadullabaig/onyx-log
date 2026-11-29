import { isValidOdometer } from './odometer.js';

// Request-body validation for fuel and service log entries, shared by the
// create (POST) and edit (PUT) routes. Pure: no database access.
// Each parser returns { value } with normalised fields, or { error }.

export const INVALID_ODOMETER = 'Odometer must be a whole number of km, 0 or more';

const DATE_FORMAT = /^\d{4}-\d{2}-\d{2}$/;
const BILL_PATH = /^\/uploads\/[\w.-]+$/;

// A real calendar date written as YYYY-MM-DD.
export function isValidDate(value) {
  if (typeof value !== 'string' || !DATE_FORMAT.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

const isNumber = (v) => typeof v === 'number' && Number.isFinite(v);

export function parseFuelEntry(body = {}) {
  const { date, odometer, liters, pricePerLiter, totalCost, fullTank } = body;
  // == null catches null/undefined but allows a valid 0 odometer
  if (date == null || odometer == null || liters == null || pricePerLiter == null || totalCost == null) {
    return { error: 'All fuel parameters are required' };
  }
  if (!isValidDate(date)) return { error: 'Date must be a real date written as YYYY-MM-DD' };
  if (!isValidOdometer(odometer)) return { error: INVALID_ODOMETER };
  if (!isNumber(liters) || !isNumber(pricePerLiter) || !isNumber(totalCost) || liters <= 0 || pricePerLiter <= 0 || totalCost < 0) {
    return { error: 'Liters and price must be greater than 0; cost cannot be negative' };
  }
  return { value: { date, odometer, liters, pricePerLiter, totalCost, fullTank: fullTank ? 1 : 0 } };
}

// taskIds: planner jobs this service ticks off. Omitted (undefined) means
// "leave the links as they are"; an array replaces them.
export function parseServiceEntry(body = {}) {
  const { date, odometer, category, cost, isDiy, description, billPath, taskIds } = body;
  if (!date || odometer == null || !category) {
    return { error: 'Date, odometer, and category are required' };
  }
  if (!isValidDate(date)) return { error: 'Date must be a real date written as YYYY-MM-DD' };
  if (!isValidOdometer(odometer)) return { error: INVALID_ODOMETER };
  if (typeof category !== 'string' || !category.trim()) return { error: 'Category must be text' };
  if (cost != null && (!isNumber(cost) || cost < 0)) return { error: 'Cost must be a number, 0 or more' };
  if (description != null && typeof description !== 'string') return { error: 'Description must be text' };
  // Only accept a receipt path that points at a file directly inside /uploads.
  if (billPath && (typeof billPath !== 'string' || !BILL_PATH.test(billPath))) {
    return { error: 'Invalid receipt path' };
  }

  let ids;
  if (taskIds !== undefined) {
    if (!Array.isArray(taskIds) || !taskIds.every(id => Number.isInteger(id) && id > 0)) {
      return { error: 'taskIds must be a list of planner job ids' };
    }
    ids = [...new Set(taskIds)];
  }

  return {
    value: {
      date,
      odometer,
      category: category.trim(),
      cost: cost ?? 0,
      isDiy: isDiy ? 1 : 0,
      description: description ?? '',
      billPath: billPath || null,
      taskIds: ids
    }
  };
}

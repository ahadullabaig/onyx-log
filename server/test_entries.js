import assert from 'assert';
import { isValidDate, parseFuelEntry, parseServiceEntry, INVALID_ODOMETER } from './entries.js';

console.log('--- Entry Validation Tests ---');

const fuel = (fields) => parseFuelEntry({ date: '2026-07-02', odometer: 5120, liters: 11.4, pricePerLiter: 106, totalCost: 1208.4, fullTank: true, ...fields });
const service = (fields) => parseServiceEntry({ date: '2026-06-15', odometer: 4800, category: 'Chain Maintenance', ...fields });

// Test 1: Real calendar dates only
{
  for (const ok of ['2026-07-02', '2024-02-29']) assert.strictEqual(isValidDate(ok), true, ok);
  for (const bad of ['2026-02-30', '2025-02-29', '2026-13-01', '2026-7-2', '02-07-2026', '', null, 20260702]) {
    assert.strictEqual(isValidDate(bad), false, String(bad));
  }
  console.log('✔ Test 1 passed: Date validation');
}

// Test 2: A valid fill-up is normalised
{
  const { value, error } = fuel();
  assert.strictEqual(error, undefined);
  assert.deepStrictEqual(value, { date: '2026-07-02', odometer: 5120, liters: 11.4, pricePerLiter: 106, totalCost: 1208.4, fullTank: 1 });
  assert.strictEqual(fuel({ fullTank: false }).value.fullTank, 0);
  assert.strictEqual(fuel({ totalCost: 0 }).value.totalCost, 0);
  console.log('✔ Test 2 passed: Valid fill-up');
}

// Test 3: Fill-up rejections
{
  assert.strictEqual(fuel({ liters: undefined }).error, 'All fuel parameters are required');
  assert.match(fuel({ date: '2026-02-30' }).error, /real date/);
  assert.strictEqual(fuel({ odometer: 12.5 }).error, INVALID_ODOMETER);
  assert.strictEqual(fuel({ odometer: -1 }).error, INVALID_ODOMETER);
  for (const bad of [{ liters: 0 }, { pricePerLiter: -1 }, { totalCost: -5 }, { liters: '11.4' }, { liters: NaN }]) {
    assert.match(fuel(bad).error, /greater than 0/, JSON.stringify(bad));
  }
  console.log('✔ Test 3 passed: Fill-up rejections');
}

// Test 4: A valid service entry is normalised; taskIds omitted stays undefined
{
  const { value } = service({ cost: 250, isDiy: true, description: 'Lubed', billPath: '/uploads/bill-1.png' });
  assert.deepStrictEqual(value, {
    date: '2026-06-15', odometer: 4800, category: 'Chain Maintenance', cost: 250, isDiy: 1,
    description: 'Lubed', billPath: '/uploads/bill-1.png', taskIds: undefined
  });
  const bare = service().value;
  assert.strictEqual(bare.cost, 0);
  assert.strictEqual(bare.description, '');
  assert.strictEqual(bare.billPath, null);
  console.log('✔ Test 4 passed: Valid service entry');
}

// Test 5: taskIds is a de-duplicated list of positive integers; [] clears links
{
  assert.deepStrictEqual(service({ taskIds: [3, 1, 3] }).value.taskIds, [3, 1]);
  assert.deepStrictEqual(service({ taskIds: [] }).value.taskIds, []);
  for (const bad of [[0], [1.5], ['2'], 'all', [null]]) {
    assert.match(service({ taskIds: bad }).error, /taskIds/, JSON.stringify(bad));
  }
  console.log('✔ Test 5 passed: taskIds');
}

// Test 6: Service rejections
{
  assert.match(service({ category: '' }).error, /required/);
  assert.strictEqual(service({ odometer: 1.5 }).error, INVALID_ODOMETER);
  assert.match(service({ cost: -1 }).error, /Cost/);
  assert.strictEqual(service({ billPath: '/uploads/../../etc/passwd' }).error, 'Invalid receipt path');
  assert.strictEqual(service({ billPath: '/elsewhere/bill.png' }).error, 'Invalid receipt path');
  console.log('✔ Test 6 passed: Service rejections');
}

console.log('--- ALL ENTRY VALIDATION TESTS PASSED ---');

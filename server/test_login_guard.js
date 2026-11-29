import assert from 'assert';
import { createLoginGuard, retryText } from './loginGuard.js';

// A guard on a clock the tests move by hand.
function setup(options = {}) {
  let t = 1_000_000;
  const guard = createLoginGuard({ now: () => t, ...options });
  return { guard, advance: (ms) => { t += ms; } };
}

const MIN = 60 * 1000;

console.log('--- Login guard tests ---');

// 1. Four wrong codes are allowed; the fifth locks the client for 15 minutes.
{
  const { guard } = setup();
  for (let i = 1; i <= 4; i++) {
    assert.deepStrictEqual(guard.check('a'), { allowed: true });
    assert.deepStrictEqual(guard.fail('a'), { remaining: 5 - i });
  }
  assert.deepStrictEqual(guard.check('a'), { allowed: true });
  assert.deepStrictEqual(guard.fail('a'), { lockedForMs: 15 * MIN });
  const verdict = guard.check('a');
  assert.strictEqual(verdict.allowed, false);
  assert.strictEqual(verdict.retryAfterMs, 15 * MIN);
  console.log('1. fifth wrong code locks for 15 minutes: OK');
}

// 2. A lockout ends on time, and another client is never affected by it.
{
  const { guard, advance } = setup();
  for (let i = 0; i < 5; i++) guard.fail('a');
  assert.deepStrictEqual(guard.check('b'), { allowed: true });
  advance(15 * MIN - 1);
  assert.strictEqual(guard.check('a').allowed, false);
  assert.strictEqual(guard.check('a').retryAfterMs, 1);
  advance(1);
  assert.deepStrictEqual(guard.check('a'), { allowed: true });
  console.log('2. lockout ends on time and is per client: OK');
}

// 3. Each further lockout doubles, up to 24 hours.
{
  const { guard, advance } = setup();
  const lockOnce = () => { let r; for (let i = 0; i < 5; i++) r = guard.fail('a'); return r.lockedForMs; };
  assert.strictEqual(lockOnce(), 15 * MIN);
  advance(15 * MIN);
  assert.strictEqual(lockOnce(), 30 * MIN);
  advance(30 * MIN);
  assert.strictEqual(lockOnce(), 60 * MIN);
  advance(60 * MIN);
  let last;
  for (let n = 0; n < 10; n++) {
    last = lockOnce();
    advance(last);
  }
  assert.strictEqual(last, 24 * 60 * MIN);
  console.log('3. lockouts double up to 24 hours: OK');
}

// 4. Failures older than the 15-minute window don't count toward a lockout.
{
  const { guard, advance } = setup();
  for (let i = 0; i < 4; i++) guard.fail('a');
  advance(15 * MIN);
  assert.deepStrictEqual(guard.check('a'), { allowed: true });
  assert.deepStrictEqual(guard.fail('a'), { remaining: 4 });
  console.log('4. old failures fall out of the window: OK');
}

// 5. A correct code clears the record, including the doubling.
{
  const { guard, advance } = setup();
  for (let i = 0; i < 5; i++) guard.fail('a');
  advance(15 * MIN);
  for (let i = 0; i < 3; i++) guard.fail('a');
  guard.succeed('a');
  assert.deepStrictEqual(guard.fail('a'), { remaining: 4 });
  let r;
  for (let i = 0; i < 4; i++) r = guard.fail('a');
  assert.deepStrictEqual(r, { lockedForMs: 15 * MIN });
  console.log('5. a correct code clears failures and lockouts: OK');
}

// 6. A client quiet for a day is forgotten, so the doubling starts over.
{
  const { guard, advance } = setup();
  for (let i = 0; i < 5; i++) guard.fail('a');
  advance(24 * 60 * MIN);
  guard.check('a');
  let r;
  for (let i = 0; i < 5; i++) r = guard.fail('a');
  assert.deepStrictEqual(r, { lockedForMs: 15 * MIN });
  console.log('6. a quiet client is forgotten after a day: OK');
}

// 7. Guessing from many addresses: past 30 wrong codes in an hour, attempts are
//    spaced 30 seconds apart for everyone, then the spacing lifts.
{
  const { guard, advance } = setup();
  for (let i = 0; i < 30; i++) {
    assert.strictEqual(guard.check(`ip${i}`).allowed, true);
    guard.fail(`ip${i}`);
  }
  // The last attempt was just now, so the next one waits out the spacing.
  assert.strictEqual(guard.check('fresh').allowed, false);
  advance(30_000);
  assert.deepStrictEqual(guard.check('fresh'), { allowed: true });
  const blocked = guard.check('another');
  assert.strictEqual(blocked.allowed, false);
  assert.strictEqual(blocked.retryAfterMs, 30_000);
  advance(29_999);
  assert.strictEqual(guard.check('another').allowed, false);
  advance(1);
  assert.deepStrictEqual(guard.check('another'), { allowed: true });
  advance(60 * MIN);
  assert.deepStrictEqual(guard.check('x'), { allowed: true });
  assert.deepStrictEqual(guard.check('y'), { allowed: true });
  console.log('7. many addresses trigger global spacing, which lifts after an hour: OK');
}

// 8. Memory stays bounded: past the cap, the client seen longest ago is dropped.
{
  const { guard } = setup({ maxClients: 3 });
  for (const key of ['a', 'b', 'c', 'd']) guard.fail(key);
  for (let i = 0; i < 4; i++) guard.fail('b');
  assert.strictEqual(guard.check('b').allowed, false);
  assert.deepStrictEqual(guard.fail('a'), { remaining: 4 });
  console.log('8. the client table is capped: OK');
}

// 9. Wait wording.
{
  assert.strictEqual(retryText(1), 'Try again in 1 second.');
  assert.strictEqual(retryText(3000), 'Try again in 3 seconds.');
  assert.strictEqual(retryText(15 * MIN), 'Try again in 15 minutes.');
  assert.strictEqual(retryText(60 * MIN), 'Try again in 1 hour.');
  assert.strictEqual(retryText(24 * 60 * MIN), 'Try again in 24 hours.');
  console.log('9. wait wording: OK');
}

console.log('--- ALL LOGIN GUARD TESTS PASSED ---');

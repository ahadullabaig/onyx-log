// Slows down guessing at the shared access code. Pure and clock-injected so
// tests can drive it; server.js keeps one instance in memory. The app runs on
// a single Fly machine, so in-memory counts are enough: a restart only forgets
// them.
//
// Per client (keyed by IP address): after `maxFailures` wrong codes within
// `windowMs`, the client is locked out for `lockMs`. Each further lockout
// doubles that, up to `maxLockMs`. A correct code clears the client's record,
// and a client quiet for `maxLockMs` is forgotten.
//
// Across all clients: once `globalFailures` wrong codes arrive within
// `globalWindowMs` (someone rotating addresses), login attempts are spaced at
// least `globalSpacingMs` apart: about 120 guesses an hour however many
// addresses are used, while the owner waits at most that long to sign in.

export const DEFAULTS = {
  maxFailures: 5,
  windowMs: 15 * 60 * 1000,
  lockMs: 15 * 60 * 1000,
  maxLockMs: 24 * 60 * 60 * 1000,
  globalFailures: 30,
  globalWindowMs: 60 * 60 * 1000,
  globalSpacingMs: 30 * 1000,
  maxClients: 10000
};

export function createLoginGuard(options = {}) {
  const o = { ...DEFAULTS, ...options };
  const now = options.now || Date.now;
  // key -> { failures: [timestamps], lockedUntil, lockouts, lastSeen }
  const clients = new Map();
  let globalFails = [];
  let lastAttempt = -Infinity;

  function prune(t) {
    globalFails = globalFails.filter(ts => t - ts < o.globalWindowMs);
    for (const [key, c] of clients) {
      c.failures = c.failures.filter(ts => t - ts < o.windowMs);
      if (!c.failures.length && c.lockedUntil <= t && t - c.lastSeen >= o.maxLockMs) clients.delete(key);
    }
  }

  // May `key` try a code now? { allowed: true } or { allowed: false, retryAfterMs }.
  function check(key) {
    const t = now();
    prune(t);
    const c = clients.get(key);
    if (c && c.lockedUntil > t) return { allowed: false, retryAfterMs: c.lockedUntil - t };
    if (globalFails.length >= o.globalFailures && t - lastAttempt < o.globalSpacingMs) {
      return { allowed: false, retryAfterMs: o.globalSpacingMs - (t - lastAttempt) };
    }
    lastAttempt = t;
    return { allowed: true };
  }

  // Record a wrong code from `key`. Returns { lockedForMs } when this failure
  // locked the client out, else { remaining } tries before it would.
  function fail(key) {
    const t = now();
    globalFails.push(t);
    let c = clients.get(key);
    if (!c) {
      // Bound memory: past the cap, forget the client seen longest ago.
      if (clients.size >= o.maxClients) clients.delete(clients.keys().next().value);
      c = { failures: [], lockedUntil: 0, lockouts: 0, lastSeen: t };
      clients.set(key, c);
    }
    c.lastSeen = t;
    c.failures.push(t);
    if (c.failures.length >= o.maxFailures) {
      const lockFor = Math.min(o.lockMs * 2 ** c.lockouts, o.maxLockMs);
      c.lockedUntil = t + lockFor;
      c.lockouts += 1;
      c.failures = [];
      return { lockedForMs: lockFor };
    }
    return { remaining: o.maxFailures - c.failures.length };
  }

  // A correct code: forget the client's failures and lockouts.
  function succeed(key) {
    clients.delete(key);
  }

  return { check, fail, succeed };
}

// "Try again in 15 minutes", "Try again in 3 seconds".
export function retryText(ms) {
  const seconds = Math.max(1, Math.ceil(ms / 1000));
  if (seconds < 60) return `Try again in ${seconds} ${seconds === 1 ? 'second' : 'seconds'}.`;
  const minutes = Math.ceil(seconds / 60);
  if (minutes < 60) return `Try again in ${minutes} ${minutes === 1 ? 'minute' : 'minutes'}.`;
  const hours = Math.ceil(minutes / 60);
  return `Try again in ${hours} ${hours === 1 ? 'hour' : 'hours'}.`;
}

// Display helpers. Dates are stored as plain YYYY-MM-DD strings, so they are
// formatted from their parts and never through Date (which would shift them by
// the timezone).

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// Today as YYYY-MM-DD in the rider's own timezone (toISOString would give the
// UTC date, which is yesterday before 05:30 in India).
export function todayLocal() {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

function parts(iso) {
  const [y, m, d] = String(iso).split('-').map(Number);
  return { y, m, d };
}

// "2 Jul 2026"
export function fmtDate(iso) {
  if (!iso) return '';
  const { y, m, d } = parts(iso);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

// "2 Jul"
export function fmtDayMonth(iso) {
  if (!iso) return '';
  const { m, d } = parts(iso);
  return `${d} ${MONTHS[m - 1]}`;
}

export function fmtYear(iso) {
  return iso ? String(parts(iso).y) : '';
}

// "July 2025"
export function fmtMonthYear(iso) {
  if (!iso) return '';
  const { y, m } = parts(iso);
  const long = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  return `${long[m - 1]} ${y}`;
}

export function fmtNum(n, digits = 0) {
  return Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

export function fmtINR(n, digits = 0) {
  return `₹${fmtNum(n, digits)}`;
}

export function fmtKm(n) {
  return `${fmtNum(n)} km`;
}

// "1 day" / "3 days"
export function plural(n, one, many) {
  return `${fmtNum(n)} ${n === 1 ? one : many}`;
}

// Parse a user-typed number, tolerating thousands separators.
export function parseNum(value) {
  if (value === '' || value == null) return NaN;
  return Number(String(value).replace(/,/g, '').trim());
}

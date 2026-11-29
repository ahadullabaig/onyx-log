// Read-side summaries of the fuel log for display. Per-entry km/L and the
// overall average are computed on the server (fuelEconomy.js); this only picks
// highlights out of what it returned.

// Usable fuel capacity, from the specs sheet.
export const TANK_LITRES = 15;

// logs: GET /api/fuel rows (any order).
export function fuelSummary(logs = []) {
  const byOdo = [...logs].sort((a, b) => a.odometer - b.odometer || a.id - b.id);
  const withMileage = byOdo.filter(l => l.mileage != null);

  const best = withMileage.reduce((top, l) => (!top || l.mileage > top.mileage ? l : top), null);
  const latest = withMileage.length ? withMileage[withMileage.length - 1] : null;

  const first = byOdo[0] || null;
  const last = byOdo.length ? byOdo[byOdo.length - 1] : null;
  const priceChange = first && last && first !== last && first.price_per_liter > 0
    ? ((last.price_per_liter - first.price_per_liter) / first.price_per_liter) * 100
    : null;

  // Baseline for a live preview of the next fill: the last full tank, plus any
  // top-up litres logged since (the server carries them into the next full tank).
  let lastFull = null;
  let carried = 0;
  for (const l of byOdo) {
    if (l.full_tank === 1) {
      lastFull = l;
      carried = 0;
    } else {
      carried += l.liters;
    }
  }

  const fullCount = byOdo.filter(l => l.full_tank === 1).length;

  return { byOdo, withMileage, best, latest, first, last, priceChange, lastFull, carried, fullCount };
}

// "1.2 above your average", or "Level with your average" when both show the
// same figure to one decimal place.
export function versusAverage(value, average) {
  const diff = Math.round(value * 10) / 10 - Math.round(average * 10) / 10;
  if (Math.abs(diff) < 0.05) return 'Level with your average';
  return `${Math.abs(diff).toFixed(1)} ${diff > 0 ? 'above' : 'below'} your average`;
}

// km/L this fill would record if saved as a full tank, or null when it can't
// be worked out yet. Mirrors the server's full-to-full rule.
export function previewEconomy({ odometer, liters, fullTank }, summary) {
  if (!fullTank || !summary.lastFull) return null;
  const distance = odometer - summary.lastFull.odometer;
  const litres = liters + summary.carried;
  if (!(distance > 0) || !(litres > 0)) return null;
  return distance / litres;
}

// Bar heights for a set of km/L values: scaled to the data so both 30 and 70
// km/L histories fill the chart, with a little headroom.
export function barScale(values) {
  if (!values.length) return { min: 0, max: 1 };
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const pad = Math.max(1, (hi - lo) * 0.25);
  return { min: Math.max(0, Math.floor(lo - pad)), max: Math.ceil(hi + pad / 2) };
}

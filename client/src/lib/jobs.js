// Presentation helpers for planner tasks. Due dates and statuses come from the
// server (planner.js); this only words them and orders them for display.

import { fmtDate, fmtNum, plural } from './format';

const DAYS_PER_MONTH = 30.44;

function monthsText(m) {
  if (m === 1) return 'a month';
  if (m === 12) return 'a year';
  if (m % 12 === 0) return `${m / 12} years`;
  return `${m} months`;
}

// "Every 500 km or a month", "Every 2 years", "Every 7,500 km"
export function intervalText(task) {
  const km = task.interval_km ? `${fmtNum(task.interval_km)} km` : null;
  const time = task.interval_months ? monthsText(task.interval_months) : null;
  if (km && time) return `Every ${km} or ${time}`;
  if (km || time) return `Every ${km || time}`;
  return 'No interval set';
}

// "Last done 15 Jun 2026 at 4,800 km", "Last done 15 Aug 2025", "No baseline yet".
// Adds ", from the service log" when a linked service log set the date.
export function lastDoneText(task) {
  const source = task.baselineSource === 'log' ? ', from the service log' : '';
  if (task.last_done_date && task.last_done_odometer != null) {
    return `Last done ${fmtDate(task.last_done_date)} at ${fmtNum(task.last_done_odometer)} km${source}`;
  }
  if (task.last_done_date) return `Last done ${fmtDate(task.last_done_date)}${source}`;
  if (task.last_done_odometer != null) return `Last done at ${fmtNum(task.last_done_odometer)} km`;
  return 'No baseline yet';
}

const kmShare = (km, task) => (task.interval_km ? km / task.interval_km : null);
const dayShare = (days, task) => (task.interval_months ? days / (task.interval_months * DAYS_PER_MONTH) : null);

// How late an overdue task is, measured by whichever trigger has overshot more
// (as a share of its interval). Returns the figure to show and a sort score.
export function lateness(task) {
  const kmOver = task.dueInKm != null && task.dueInKm <= 0 ? -task.dueInKm : null;
  const daysOver = task.dueInDays != null && task.dueInDays <= 0 ? -task.dueInDays : null;
  const kmScore = kmOver != null ? kmShare(kmOver, task) ?? 0 : -1;
  const dayScore = daysOver != null ? dayShare(daysOver, task) ?? 0 : -1;

  if (dayScore >= kmScore && daysOver != null) {
    if (daysOver === 0) return { score: 0, num: 'Due', unit: 'today', text: 'due today' };
    return { score: dayScore, num: fmtNum(daysOver), unit: daysOver === 1 ? 'day late' : 'days late', text: `${plural(daysOver, 'day', 'days')} late` };
  }
  if (kmOver != null) {
    if (kmOver === 0) return { score: 0, num: 'Due', unit: 'now', text: 'due now' };
    return { score: kmScore, num: fmtNum(kmOver), unit: 'km late', text: `${fmtNum(kmOver)} km late` };
  }
  return { score: 0, num: 'Due', unit: 'now', text: 'due now' };
}

// What is left before a task falls due, led by whichever trigger is closer
// (as a share of its interval). `alt` is the other trigger ("8,970 km"), if the
// task has both; `text` words the whole thing ("177 days or 8,970 km").
export function remaining(task) {
  const km = task.dueInKm != null && task.dueInKm > 0 ? task.dueInKm : null;
  const days = task.dueInDays != null && task.dueInDays > 0 ? task.dueInDays : null;
  const kmScore = km != null ? kmShare(km, task) ?? Infinity : Infinity;
  const dayScore = days != null ? dayShare(days, task) ?? Infinity : Infinity;

  let left;
  if (days != null && dayScore <= kmScore) {
    left = { score: dayScore, num: fmtNum(days), unit: days === 1 ? 'day' : 'days', alt: km != null ? `${fmtNum(km)} km` : null };
  } else if (km != null) {
    left = { score: kmScore, num: fmtNum(km), unit: 'km', alt: days != null ? plural(days, 'day', 'days') : null };
  } else {
    return { score: Infinity, num: '—', unit: '', alt: null, text: 'now' };
  }
  left.text = `${left.num} ${left.unit}${left.alt ? ` or ${left.alt}` : ''}`;
  return left;
}

// Split tasks into the three groups the screens show, each in display order.
export function groupTasks(tasks = []) {
  const overdue = tasks
    .filter(t => t.status === 'Overdue')
    .map(t => ({ ...t, late: lateness(t) }))
    .sort((a, b) => b.late.score - a.late.score || a.task_name.localeCompare(b.task_name));

  const upcoming = tasks
    .filter(t => t.status === 'Due Soon' || t.status === 'Upcoming')
    .map(t => ({ ...t, left: remaining(t) }))
    .sort((a, b) => a.left.score - b.left.score || a.task_name.localeCompare(b.task_name));

  const unset = tasks
    .filter(t => t.status === 'Unconfigured')
    .sort((a, b) => a.task_name.localeCompare(b.task_name));

  return { overdue, upcoming, unset };
}

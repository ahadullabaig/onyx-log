import { dbRun, dbAll } from './db.js';

// Links between service logs and the planner jobs they tick off
// (maintenance_log_tasks). Foreign keys are not enforced, so callers remove a
// log's or job's links when deleting it, and reads join both tables so a stray
// row is ignored.

// Ids in `ids` that are not planner jobs.
export async function unknownTaskIds(ids) {
  if (!ids.length) return [];
  const rows = await dbAll(
    `SELECT id FROM maintenance_planner WHERE id IN (${ids.map(() => '?').join(', ')})`,
    ids
  );
  const found = new Set(rows.map(r => r.id));
  return ids.filter(id => !found.has(id));
}

// Replace the set of jobs a log ticks off.
export async function setLogTasks(logId, taskIds) {
  await dbRun('DELETE FROM maintenance_log_tasks WHERE log_id = ?', [logId]);
  for (const taskId of taskIds) {
    await dbRun('INSERT OR IGNORE INTO maintenance_log_tasks (log_id, task_id) VALUES (?, ?)', [logId, taskId]);
  }
}

export function removeLogLinks(logId) {
  return dbRun('DELETE FROM maintenance_log_tasks WHERE log_id = ?', [logId]);
}

export function removeTaskLinks(taskId) {
  return dbRun('DELETE FROM maintenance_log_tasks WHERE task_id = ?', [taskId]);
}

// Every link with its log's date and odometer, for applyLinkedBaselines().
export function plannerLinks() {
  return dbAll(`
    SELECT l.task_id, l.log_id, m.date, m.odometer
    FROM maintenance_log_tasks l
    JOIN maintenance_logs m ON m.id = l.log_id
    JOIN maintenance_planner p ON p.id = l.task_id
  `);
}

// Map of log id -> ids of the planner jobs it ticks off.
export async function taskIdsByLog() {
  const rows = await dbAll(`
    SELECT l.log_id, l.task_id
    FROM maintenance_log_tasks l
    JOIN maintenance_logs m ON m.id = l.log_id
    JOIN maintenance_planner p ON p.id = l.task_id
    ORDER BY l.task_id
  `);
  const byLog = new Map();
  for (const { log_id, task_id } of rows) {
    if (!byLog.has(log_id)) byLog.set(log_id, []);
    byLog.get(log_id).push(task_id);
  }
  return byLog;
}

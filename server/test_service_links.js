import fs from 'fs';
import os from 'os';
import path from 'path';
import assert from 'assert';

// Run against a throwaway database, never the real server/database.db.
// db.js reads DATA_DIR when it is imported, so set it before the dynamic import.
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'onyx-test-'));
process.env.DATA_DIR = tmpDir;
process.on('exit', () => fs.rmSync(tmpDir, { recursive: true, force: true }));

const { dbRun, dbGet, dbAll, dbReady } = await import('./db.js');
const links = await import('./serviceLinks.js');
const { applyLinkedBaselines } = await import('./planner.js');
await dbReady;

console.log('--- Service Log Link Tests ---');

const taskId = async (name) => (await dbGet('SELECT id FROM maintenance_planner WHERE task_name = ?', [name])).id;
const addLog = async (date, odometer) =>
  (await dbRun("INSERT INTO maintenance_logs (date, odometer, category) VALUES (?, ?, 'Chain Maintenance')", [date, odometer])).id;
const baselineOf = async (id) => {
  const tasks = await dbAll('SELECT * FROM maintenance_planner WHERE id = ?', [id]);
  return applyLinkedBaselines(tasks, await links.plannerLinks())[0];
};

const chain = await taskId('Chain Clean & Lube');
const oil = await taskId('Engine Oil & Oil Filter');

// Test 1: The link table exists after migration
{
  const table = await dbGet("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'maintenance_log_tasks'");
  assert.ok(table);
  console.log('✔ Test 1 passed: Link table created');
}

// Test 2: Unknown planner ids are reported
{
  assert.deepStrictEqual(await links.unknownTaskIds([chain, 99999]), [99999]);
  assert.deepStrictEqual(await links.unknownTaskIds([]), []);
  console.log('✔ Test 2 passed: Unknown ids');
}

// Test 3: A linked log sets the baseline; replacing the links moves it
{
  await dbRun('UPDATE maintenance_planner SET last_done_date = ?, last_done_odometer = ? WHERE id = ?', ['2026-06-15', 4800, chain]);
  const log = await addLog('2026-10-01', 5200);
  await links.setLogTasks(log, [chain, oil]);

  assert.deepStrictEqual((await links.taskIdsByLog()).get(log), [chain, oil].sort((a, b) => a - b));
  const linked = await baselineOf(chain);
  assert.strictEqual(linked.last_done_date, '2026-10-01');
  assert.strictEqual(linked.baselineSource, 'log');
  assert.strictEqual(linked.manualLastDoneDate, '2026-06-15');

  await links.setLogTasks(log, [oil]);
  const unlinked = await baselineOf(chain);
  assert.strictEqual(unlinked.last_done_date, '2026-06-15');
  assert.strictEqual(unlinked.baselineSource, 'manual');
  console.log('✔ Test 3 passed: Linking and re-linking');
}

// Test 4: Deleting a log (and its links) falls back to the stored baseline,
// even after the job was edited while linked
{
  const log = await addLog('2026-11-01', 5300);
  await links.setLogTasks(log, [chain]);
  assert.strictEqual((await baselineOf(chain)).last_done_odometer, 5300);

  // An edit round-trips the stored baseline (as the planner form does), not the derived one
  const before = await baselineOf(chain);
  await dbRun(
    'UPDATE maintenance_planner SET interval_km = ?, last_done_date = ?, last_done_odometer = ? WHERE id = ?',
    [600, before.manualLastDoneDate, before.manualLastDoneOdometer, chain]
  );

  await dbRun('DELETE FROM maintenance_logs WHERE id = ?', [log]);
  await links.removeLogLinks(log);
  const after = await baselineOf(chain);
  assert.strictEqual(after.last_done_date, '2026-06-15');
  assert.strictEqual(after.last_done_odometer, 4800);
  assert.strictEqual(after.interval_km, 600);
  console.log('✔ Test 4 passed: Delete falls back');
}

// Test 5: Stray links (deleted log or job) are ignored on read and removable
{
  const log = await addLog('2026-11-10', 5400);
  await links.setLogTasks(log, [chain]);
  await dbRun('DELETE FROM maintenance_logs WHERE id = ?', [log]); // no link cleanup
  assert.strictEqual((await baselineOf(chain)).last_done_date, '2026-06-15');
  assert.ok(!(await links.taskIdsByLog()).has(log));

  const custom = (await dbRun("INSERT INTO maintenance_planner (task_name, interval_months, is_custom) VALUES ('Test job', 3, 1)")).id;
  const log2 = await addLog('2026-11-12', 5450);
  await links.setLogTasks(log2, [custom]);
  await links.removeTaskLinks(custom);
  assert.deepStrictEqual((await links.taskIdsByLog()).get(log2), undefined);
  console.log('✔ Test 5 passed: Stray links');
}

console.log('--- ALL SERVICE LOG LINK TESTS PASSED ---');
process.exit(0);

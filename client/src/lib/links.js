// Which planner job a service category clearly covers, used to pre-tick the
// "tick off in the planner" choices. One-to-one matches only: a general
// service can cover several jobs, so the rider picks those.
const CATEGORY_TASK = {
  'Engine Oil': 'Engine Oil & Oil Filter',
  'Chain Maintenance': 'Chain Clean & Lube',
  'Air Filter': 'Air Filter Replacement',
  'Brake Pads': 'Brake Pad Inspection',
  'Coolant': 'Coolant Replacement',
  'Spark Plug': 'Spark Plug Replacement'
};

// Ids of the planner tasks to pre-tick for a category.
export function suggestedTaskIds(category, tasks = []) {
  const name = CATEGORY_TASK[category];
  const match = name && tasks.find(t => t.task_name === name);
  return match ? [match.id] : [];
}

import React, { useState } from 'react';
import Sheet from './Sheet';
import ConfirmDelete from './ConfirmDelete';
import { apiFetch } from '../api';
import { todayLocal, parseNum } from '../lib/format';

async function errorFrom(res, fallback) {
  try {
    const data = await res.json();
    return data.error || fallback;
  } catch {
    return fallback;
  }
}

const isWholeKm = (n) => Number.isInteger(n) && n >= 0;

function CompleteForm({ task, currentOdo, onDone }) {
  const [date, setDate] = useState(todayLocal());
  const [odo, setOdo] = useState(currentOdo ? String(currentOdo) : '');
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const isBaseline = task.status === 'Unconfigured';

  const submit = async (e) => {
    e.preventDefault();
    const reading = parseNum(odo);
    if (!date) return setError('Pick the date the job was done.');
    if (!isWholeKm(reading)) return setError('Enter the odometer as a whole number of km.');

    setSaving(true);
    setError(null);
    try {
      const res = await apiFetch(`/api/planner/${task.id}/complete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ completionDate: date, completionOdometer: reading })
      });
      if (!res.ok) throw new Error(await errorFrom(res, 'Could not save that. Try again.'));
      onDone();
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  return (
    <form className="form" onSubmit={submit} noValidate>
      <p className="sheet-text">
        {isBaseline
          ? `When was ${task.task_name} last done? Onyx counts down to the next one from there.`
          : `Log ${task.task_name} as done. The countdown restarts from this date and reading.`}
      </p>
      <div className="form-row">
        <div className="field">
          <label className="field-label" htmlFor="cf-date">Date done</label>
          <input id="cf-date" className="input" type="date" value={date} max={todayLocal()} onChange={e => setDate(e.target.value)} />
        </div>
        <div className="field">
          <label className="field-label" htmlFor="cf-odo">Odometer, km</label>
          <input id="cf-odo" className="input input-lg" type="number" inputMode="numeric" min="0" step="1" value={odo} onChange={e => setOdo(e.target.value)} />
        </div>
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={saving}>
          <span>{saving ? 'Saving…' : isBaseline ? 'Save baseline' : 'Mark done'}</span>
        </button>
      </div>
    </form>
  );
}

// Mark a planner job done, or set the baseline of one that has none.
export function CompleteTaskSheet({ task, currentOdo, onClose, onDone }) {
  const title = task?.status === 'Unconfigured' ? 'Set baseline' : 'Mark done';
  return (
    <Sheet open={Boolean(task)} onClose={onClose} title={title}>
      {task && <CompleteForm task={task} currentOdo={currentOdo} onDone={onDone} />}
    </Sheet>
  );
}

// Optional positive whole number from a text field: null when blank, NaN when invalid.
function optionalCount(value) {
  if (String(value).trim() === '') return null;
  const n = parseNum(value);
  return Number.isInteger(n) && n > 0 ? n : NaN;
}

function TaskForm({ task, onDone }) {
  const editing = Boolean(task);
  const [name, setName] = useState(task?.task_name ?? '');
  const [km, setKm] = useState(task?.interval_km != null ? String(task.interval_km) : '');
  const [months, setMonths] = useState(task?.interval_months != null ? String(task.interval_months) : '');
  const [date, setDate] = useState(task?.last_done_date ?? '');
  const [odo, setOdo] = useState(task?.last_done_odometer != null ? String(task.last_done_odometer) : '');
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const intervalKm = optionalCount(km);
    const intervalMonths = optionalCount(months);
    const reading = odo.trim() === '' ? null : parseNum(odo);

    if (!name.trim()) return setError('Give the job a name.');
    if (Number.isNaN(intervalKm) || Number.isNaN(intervalMonths)) return setError('Intervals must be whole numbers above 0.');
    if (intervalKm == null && intervalMonths == null) return setError('Set an interval in km, months, or both.');
    if (reading != null && !isWholeKm(reading)) return setError('Enter the odometer as a whole number of km.');

    setSaving(true);
    setError(null);
    try {
      const res = await apiFetch(editing ? `/api/planner/${task.id}` : '/api/planner', {
        method: editing ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          taskName: name.trim(),
          intervalKm,
          intervalMonths,
          lastDoneDate: date || null,
          lastDoneOdometer: reading
        })
      });
      if (!res.ok) throw new Error(await errorFrom(res, 'Could not save the job. Try again.'));
      onDone();
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  const remove = async () => {
    try {
      const res = await apiFetch(`/api/planner/${task.id}`, { method: 'DELETE' });
      if (!res.ok) {
        setError(await errorFrom(res, 'Could not delete the job.'));
        return;
      }
      onDone();
    } catch {
      setError('Could not delete the job. Check your connection and try again.');
    }
  };

  return (
    <form className="form" onSubmit={submit} noValidate>
      <div className="field">
        <label className="field-label" htmlFor="tf-name">Job</label>
        <input id="tf-name" className="input input-lg" type="text" value={name} placeholder="Brake fluid replacement" onChange={e => setName(e.target.value)} />
      </div>
      <div className="form-row">
        <div className="field">
          <label className="field-label" htmlFor="tf-km">Every, km</label>
          <input id="tf-km" className="input" type="number" inputMode="numeric" min="1" step="1" value={km} placeholder="Blank if time only" onChange={e => setKm(e.target.value)} />
        </div>
        <div className="field">
          <label className="field-label" htmlFor="tf-months">Every, months</label>
          <input id="tf-months" className="input" type="number" inputMode="numeric" min="1" step="1" value={months} placeholder="Blank if km only" onChange={e => setMonths(e.target.value)} />
        </div>
      </div>
      <div className="form-row">
        <div className="field">
          <label className="field-label" htmlFor="tf-date">Last done</label>
          <input id="tf-date" className="input" type="date" value={date} max={todayLocal()} onChange={e => setDate(e.target.value)} />
        </div>
        <div className="field">
          <label className="field-label" htmlFor="tf-odo">At, km</label>
          <input id="tf-odo" className="input" type="number" inputMode="numeric" min="0" step="1" value={odo} placeholder="Odometer" onChange={e => setOdo(e.target.value)} />
        </div>
      </div>
      <p className="field-hint">Leave the last-done fields blank if you don't know them yet. A job with a km interval needs both a date and a reading before Onyx can count down.</p>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={saving}>
          <span>{saving ? 'Saving…' : editing ? 'Save job' : 'Add job'}</span>
        </button>
        {editing && task.is_custom === 1 && <ConfirmDelete label={`Delete ${task.task_name}`} onConfirm={remove} />}
      </div>
    </form>
  );
}

// Add a planner job (task = null) or edit one.
export function TaskEditSheet({ open, task, onClose, onDone }) {
  return (
    <Sheet open={open} onClose={onClose} title={task ? 'Edit job' : 'Add a job'}>
      <TaskForm task={task} onDone={onDone} />
    </Sheet>
  );
}

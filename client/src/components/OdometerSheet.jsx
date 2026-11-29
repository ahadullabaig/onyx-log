import React, { useState } from 'react';
import Sheet from './Sheet';
import { apiFetch } from '../api';
import { fmtNum, parseNum } from '../lib/format';

function OdometerForm({ current, onDone }) {
  const [value, setValue] = useState('');
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const reading = parseNum(value);
    if (!Number.isInteger(reading) || reading < 0) {
      setError('Enter the reading as a whole number of km.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const res = await apiFetch('/api/odometer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentOdometer: reading })
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Could not save the reading. Try again.');
      }
      onDone();
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  return (
    <form className="form" onSubmit={submit} noValidate>
      <div className="field">
        <label className="field-label" htmlFor="odo-reading">Reading on the dash, km</label>
        <input
          id="odo-reading"
          className="input input-xl"
          type="number"
          inputMode="numeric"
          min="0"
          step="1"
          autoFocus
          placeholder={fmtNum(current)}
          value={value}
          onChange={e => setValue(e.target.value)}
        />
      </div>
      <p className="field-hint">
        Onyx shows the highest of this reading and the odometer on your fill-ups and services, so you can also use this to fix a reading you mistyped.
      </p>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={saving}>
          <span>{saving ? 'Saving…' : 'Save reading'}</span>
        </button>
      </div>
    </form>
  );
}

function OdometerSheet({ open, current, onClose, onDone }) {
  return (
    <Sheet open={open} onClose={onClose} title="Update odometer">
      <OdometerForm current={current} onDone={onDone} />
    </Sheet>
  );
}

export default OdometerSheet;

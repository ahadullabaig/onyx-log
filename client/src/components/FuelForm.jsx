import React, { useEffect, useId, useRef, useState } from 'react';
import { apiFetch } from '../api';
import { fuelSummary, previewEconomy } from '../lib/fuel';
import { fmtINR, fmtNum, parseNum, todayLocal } from '../lib/format';

// The fill-up form: on the Fuel page's race plate for new fill-ups, and in a
// sheet to edit one (entry). Shows, as you type, the km/L this tank will
// record, using the same full-to-full rule as the server and only the fills
// logged before it (never the entry being edited).
function FuelForm({ logs, entry = null, average, currentOdo, onSaved, autoFocus = false, heading = true }) {
  const editing = Boolean(entry);
  const id = useId();
  const [date, setDate] = useState(entry?.date ?? todayLocal());
  const [liters, setLiters] = useState(entry ? String(entry.liters) : '');
  const [paid, setPaid] = useState(entry ? String(entry.total_cost) : '');
  const [odo, setOdo] = useState(entry ? String(entry.odometer) : '');
  const [full, setFull] = useState(entry ? entry.full_tank === 1 : true);
  const [error, setError] = useState(null);
  const [saved, setSaved] = useState(null);
  const [saving, setSaving] = useState(false);
  const litresRef = useRef(null);

  useEffect(() => {
    if (autoFocus) litresRef.current?.focus();
  }, [autoFocus]);

  const L = parseNum(liters);
  const P = parseNum(paid);
  const O = parseNum(odo);
  const price = L > 0 && P > 0 ? P / L : null;

  const others = logs.filter(l => l.id !== entry?.id);
  const earlier = Number.isFinite(O) ? others.filter(l => l.odometer < O) : others;
  const summary = fuelSummary(earlier);
  const lastFull = summary.lastFull;
  const preview = L > 0 && Number.isFinite(O) ? previewEconomy({ odometer: O, liters: L, fullTank: full }, summary) : null;

  let odoHint = 'What the dash reads now';
  if (lastFull && Number.isFinite(O) && O > lastFull.odometer) {
    odoHint = `${fmtNum(O - lastFull.odometer)} km since the full tank before it`;
  } else if (lastFull) {
    odoHint = `Last full tank at ${fmtNum(lastFull.odometer)} km`;
  }

  let previewNote;
  if (!full) {
    previewNote = 'A top-up has no km/L of its own. Its litres count toward the next full tank.';
  } else if (!lastFull) {
    previewNote = 'The first full tank sets the starting point for km/L.';
  } else if (preview == null) {
    previewNote = 'Fill in litres and the odometer to see this tank’s km/L.';
  } else if (average > 0) {
    const d = preview - average;
    previewNote = Math.abs(d) < 0.05
      ? `Right on your ${average.toFixed(1)} average.`
      : `${Math.abs(d).toFixed(1)} ${d > 0 ? 'above' : 'below'} your ${average.toFixed(1)} average.`;
  }

  const submit = async (e) => {
    e.preventDefault();
    setSaved(null);
    if (!(L > 0)) return setError('Enter the litres from the pump.');
    if (!(P > 0)) return setError('Enter what you paid.');
    if (!Number.isInteger(O) || O < 0) return setError('Enter the odometer as a whole number of km.');
    if (!date) return setError('Pick the date of the fill-up.');

    setSaving(true);
    setError(null);
    try {
      const res = await apiFetch(editing ? `/api/fuel/${entry.id}` : '/api/fuel', {
        method: editing ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          date,
          odometer: O,
          liters: L,
          pricePerLiter: Math.round((P / L) * 100) / 100,
          totalCost: P,
          fullTank: full
        })
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Could not save the fill-up. Try again.');
      }
      if (editing) {
        onSaved();
        return;
      }
      setSaved(`Saved ${fmtNum(L, 2)} L at ${fmtNum(O)} km.`);
      setLiters('');
      setPaid('');
      setOdo('');
      setFull(true);
      setSaving(false);
      onSaved();
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  return (
    <form className="form" onSubmit={submit} noValidate>
      {heading && <h2 id="fuel-form-title" className="plate-title">Log a fill-up</h2>}

      <div className="field">
        <label className="field-label" htmlFor={`${id}-litres`}>Litres</label>
        <input
          ref={litresRef}
          id={`${id}-litres`}
          className="input input-xl"
          type="number"
          inputMode="decimal"
          min="0"
          step="0.01"
          placeholder="0.00"
          value={liters}
          onChange={e => setLiters(e.target.value)}
        />
      </div>

      <div className="form-row">
        <div className="field">
          <label className="field-label" htmlFor={`${id}-paid`}>Paid, ₹</label>
          <input id={`${id}-paid`} className="input input-lg" type="number" inputMode="decimal" min="0" step="0.01" placeholder="0" value={paid} onChange={e => setPaid(e.target.value)} />
          <span className="field-hint">{price ? `${fmtINR(price, 2)} a litre` : 'Total from the pump'}</span>
        </div>
        <div className="field">
          <label className="field-label" htmlFor={`${id}-odo`}>Odometer, km</label>
          <input id={`${id}-odo`} className="input input-lg" type="number" inputMode="numeric" min="0" step="1" placeholder={fmtNum(currentOdo)} value={odo} onChange={e => setOdo(e.target.value)} />
          <span className="field-hint">{odoHint}</span>
        </div>
      </div>

      <div className="form-row is-tank">
        <div className="field">
          <span className="field-label" id={`${id}-tank`}>Tank</span>
          <div className="toggle-row" role="group" aria-labelledby={`${id}-tank`}>
            <button type="button" className="btn btn-ghost" aria-pressed={full} onClick={() => setFull(true)}><span>Full</span></button>
            <button type="button" className="btn btn-ghost" aria-pressed={!full} onClick={() => setFull(false)}><span>Top-up</span></button>
          </div>
        </div>
        <div className="field">
          <label className="field-label" htmlFor={`${id}-date`}>Date</label>
          <input id={`${id}-date`} className="input input-sm" type="date" value={date} max={todayLocal()} onChange={e => setDate(e.target.value)} />
        </div>
      </div>

      <div className="preview" aria-live="polite">
        <span className="field-label">This tank</span>
        {preview != null && (
          <span className="preview-num">{preview.toFixed(1)}<small>km/L</small></span>
        )}
        {previewNote && <span className="preview-note">{previewNote}</span>}
      </div>

      {error && <p className="form-error" role="alert">{error}</p>}
      {saved && !error && <p className="preview-note" role="status">{saved}</p>}

      <button type="submit" className="btn btn-primary btn-block" disabled={saving}>
        <span>{saving ? 'Saving…' : editing ? 'Save changes' : 'Save fill-up'}</span>
      </button>
    </form>
  );
}

export default FuelForm;

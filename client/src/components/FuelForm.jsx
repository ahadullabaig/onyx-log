import React, { useEffect, useRef, useState } from 'react';
import { apiFetch } from '../api';
import { previewEconomy } from '../lib/fuel';
import { fmtINR, fmtNum, parseNum, todayLocal } from '../lib/format';

// The fill-up form on the Fuel page's race plate. Shows, as you type, the km/L
// this tank will record (same full-to-full rule the server uses).
function FuelForm({ summary, average, currentOdo, onSaved, autoFocus = false }) {
  const [date, setDate] = useState(todayLocal());
  const [liters, setLiters] = useState('');
  const [paid, setPaid] = useState('');
  const [odo, setOdo] = useState('');
  const [full, setFull] = useState(true);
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
  const lastFull = summary.lastFull;
  const preview = L > 0 && Number.isFinite(O) ? previewEconomy({ odometer: O, liters: L, fullTank: full }, summary) : null;

  let odoHint = 'What the dash reads now';
  if (lastFull && Number.isFinite(O) && O > lastFull.odometer) {
    odoHint = `${fmtNum(O - lastFull.odometer)} km since the last full tank`;
  } else if (lastFull) {
    odoHint = `Last full tank at ${fmtNum(lastFull.odometer)} km`;
  }

  let previewNote;
  if (!full) {
    previewNote = 'A top-up has no km/L of its own. Its litres count toward your next full tank.';
  } else if (!lastFull) {
    previewNote = 'Your first full tank sets the starting point for km/L.';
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
      const res = await apiFetch('/api/fuel', {
        method: 'POST',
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
      setSaved(`Saved ${fmtNum(L, 2)} L at ${fmtNum(O)} km.`);
      setLiters('');
      setPaid('');
      setOdo('');
      setFull(true);
      onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="form" onSubmit={submit} noValidate>
      <h2 id="fuel-form-title" className="plate-title">Log a fill-up</h2>

      <div className="field">
        <label className="field-label" htmlFor="ff-litres">Litres</label>
        <input
          ref={litresRef}
          id="ff-litres"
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
          <label className="field-label" htmlFor="ff-paid">Paid, ₹</label>
          <input id="ff-paid" className="input input-lg" type="number" inputMode="decimal" min="0" step="0.01" placeholder="0" value={paid} onChange={e => setPaid(e.target.value)} />
          <span className="field-hint">{price ? `${fmtINR(price, 2)} a litre` : 'Total from the pump'}</span>
        </div>
        <div className="field">
          <label className="field-label" htmlFor="ff-odo">Odometer, km</label>
          <input id="ff-odo" className="input input-lg" type="number" inputMode="numeric" min="0" step="1" placeholder={fmtNum(currentOdo)} value={odo} onChange={e => setOdo(e.target.value)} />
          <span className="field-hint">{odoHint}</span>
        </div>
      </div>

      <div className="form-row is-tank">
        <div className="field">
          <span className="field-label" id="ff-tank">Tank</span>
          <div className="toggle-row" role="group" aria-labelledby="ff-tank">
            <button type="button" className="btn btn-ghost" aria-pressed={full} onClick={() => setFull(true)}><span>Full</span></button>
            <button type="button" className="btn btn-ghost" aria-pressed={!full} onClick={() => setFull(false)}><span>Top-up</span></button>
          </div>
        </div>
        <div className="field">
          <label className="field-label" htmlFor="ff-date">Date</label>
          <input id="ff-date" className="input input-sm" type="date" value={date} max={todayLocal()} onChange={e => setDate(e.target.value)} />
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
        <span>{saving ? 'Saving…' : 'Save fill-up'}</span>
      </button>
    </form>
  );
}

export default FuelForm;

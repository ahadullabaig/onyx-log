import React, { useEffect, useRef, useState } from 'react';
import { Upload, ReceiptIndianRupee, Check } from 'lucide-react';
import PageHero from './PageHero';
import Sheet from './Sheet';
import ConfirmDelete from './ConfirmDelete';
import { apiFetch, uploadUrl } from '../api';
import { fmtDate, fmtDayMonth, fmtINR, fmtKm, fmtYear, parseNum, plural, todayLocal } from '../lib/format';

const CATEGORIES = [
  'General Service',
  'Engine Oil',
  'Chain Maintenance',
  'Air Filter',
  'Brake Pads',
  'Tires',
  'Coolant',
  'Spark Plug',
  'Accessories & Mods',
  'Other Repairs'
];

// One-tap starts for the jobs logged most often.
const QUICK_LOG = [
  { label: 'Chain lube', category: 'Chain Maintenance' },
  { label: 'Oil change', category: 'Engine Oil' },
  { label: 'Brake pads', category: 'Brake Pads' },
  { label: 'Something else', category: 'General Service' }
];

const RECEIPT_TYPES = ['image/png', 'image/jpeg', 'image/jpg', 'application/pdf'];
const MAX_RECEIPT_BYTES = 10 * 1024 * 1024;

function deleteUpload(path) {
  return apiFetch(`/api/upload/${path.split('/').pop()}`, { method: 'DELETE' }).catch(() => {});
}

// Receipts go up first (POST /api/upload), then the log is saved with the
// returned path. A receipt that never gets attached to a saved log is deleted
// when the form goes away, however the sheet was closed.
function ServiceForm({ category: presetCategory, currentOdo, onDone }) {
  const [date, setDate] = useState(todayLocal());
  const [odometer, setOdometer] = useState(currentOdo ? String(currentOdo) : '');
  const [category, setCategory] = useState(presetCategory || 'General Service');
  const [cost, setCost] = useState('');
  const [isDiy, setIsDiy] = useState(false);
  const [description, setDescription] = useState('');
  const [billPath, setBillPath] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  const fileInputRef = useRef(null);
  const billPathRef = useRef(null);
  const savedRef = useRef(false);
  const mountedRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (billPathRef.current && !savedRef.current) deleteUpload(billPathRef.current);
    };
  }, []);

  const attach = (path) => {
    billPathRef.current = path;
    setBillPath(path);
  };

  const upload = async (file) => {
    if (!RECEIPT_TYPES.includes(file.type)) {
      setError('Receipts can be PNG, JPG or PDF files.');
      return;
    }
    if (file.size > MAX_RECEIPT_BYTES) {
      setError('That file is over 10 MB. Try a smaller photo or PDF.');
      return;
    }
    setError(null);
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('bill', file);
      const res = await apiFetch('/api/upload', { method: 'POST', body: formData });
      if (!res.ok) throw new Error('The receipt did not upload. Try again.');
      const { filePath } = await res.json();
      // Closed while uploading: nothing will ever reference this file.
      if (!mountedRef.current) {
        deleteUpload(filePath);
        return;
      }
      attach(filePath);
    } catch (err) {
      if (mountedRef.current) setError(err.message);
    } finally {
      if (mountedRef.current) setUploading(false);
    }
  };

  const removeReceipt = () => {
    if (billPathRef.current) deleteUpload(billPathRef.current);
    attach(null);
  };

  const onDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(e.type === 'dragenter' || e.type === 'dragover');
  };

  const onDrop = (e) => {
    onDrag(e);
    const file = e.dataTransfer.files?.[0];
    if (file) upload(file);
  };

  const submit = async (e) => {
    e.preventDefault();
    const reading = parseNum(odometer);
    const amount = cost.trim() === '' ? 0 : parseNum(cost);
    if (!date) return setError('Pick the date of the job.');
    if (!Number.isInteger(reading) || reading < 0) return setError('Enter the odometer as a whole number of km.');
    if (!Number.isFinite(amount) || amount < 0) return setError('Enter the cost in rupees, or leave it blank.');

    setSaving(true);
    setError(null);
    try {
      const res = await apiFetch('/api/maintenance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ date, odometer: reading, category, cost: amount, isDiy, description: description.trim(), billPath })
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Could not save the job. Try again.');
      }
      savedRef.current = true;
      onDone();
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  return (
    <form className="form" onSubmit={submit} noValidate>
      <div className="form-row">
        <div className="field">
          <label className="field-label" htmlFor="sf-date">Date</label>
          <input id="sf-date" className="input" type="date" value={date} max={todayLocal()} onChange={e => setDate(e.target.value)} />
        </div>
        <div className="field">
          <label className="field-label" htmlFor="sf-odo">Odometer, km</label>
          <input id="sf-odo" className="input input-lg" type="number" inputMode="numeric" min="0" step="1" value={odometer} onChange={e => setOdometer(e.target.value)} />
        </div>
      </div>

      <div className="form-row">
        <div className="field">
          <label className="field-label" htmlFor="sf-cat">Job</label>
          <select id="sf-cat" className="input" value={category} onChange={e => setCategory(e.target.value)}>
            {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div className="field">
          <label className="field-label" htmlFor="sf-cost">Cost, ₹</label>
          <input id="sf-cost" className="input input-lg" type="number" inputMode="decimal" min="0" step="1" placeholder="0" value={cost} onChange={e => setCost(e.target.value)} />
        </div>
      </div>

      <div className="field">
        <span className="field-label" id="sf-who">Who did it</span>
        <div className="toggle-row" role="group" aria-labelledby="sf-who">
          <button type="button" className="btn btn-ghost" aria-pressed={!isDiy} onClick={() => setIsDiy(false)}><span>Workshop</span></button>
          <button type="button" className="btn btn-ghost" aria-pressed={isDiy} onClick={() => setIsDiy(true)}><span>I did it</span></button>
        </div>
      </div>

      <div className="field">
        <label className="field-label" htmlFor="sf-notes">Notes</label>
        <textarea id="sf-notes" className="input" rows="3" placeholder="Parts used, what was fixed, anything to remember" value={description} onChange={e => setDescription(e.target.value)} />
      </div>

      <div className="field">
        <span className="field-label">Receipt</span>
        {billPath ? (
          <div className="upload-done">
            <Check aria-hidden="true" />
            <span>Receipt attached</span>
            <button type="button" className="btn btn-ghost btn-sm" onClick={removeReceipt}><span>Remove</span></button>
          </div>
        ) : (
          <button
            type="button"
            className={`dropzone${dragActive ? ' is-active' : ''}`}
            onClick={() => fileInputRef.current?.click()}
            onDragEnter={onDrag}
            onDragOver={onDrag}
            onDragLeave={onDrag}
            onDrop={onDrop}
            disabled={uploading}
          >
            <Upload aria-hidden="true" />
            <strong>{uploading ? 'Uploading…' : 'Add a photo or PDF of the bill'}</strong>
            <span>Drop it here or tap to choose. PNG, JPG or PDF, up to 10 MB.</span>
          </button>
        )}
        <input
          ref={fileInputRef}
          type="file"
          accept=".png,.jpg,.jpeg,.pdf"
          className="visually-hidden"
          tabIndex={-1}
          aria-hidden="true"
          onChange={e => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (file) upload(file);
          }}
        />
      </div>

      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={saving || uploading}>
          <span>{saving ? 'Saving…' : 'Save job'}</span>
        </button>
      </div>
    </form>
  );
}

function MaintenanceLog({ nav, logs, currentOdo, refresh }) {
  // { category } while the log sheet is open, null when closed.
  const [form, setForm] = useState(null);
  const [receipt, setReceipt] = useState(null);
  const [notice, setNotice] = useState(null);

  const total = logs.reduce((sum, l) => sum + (l.cost || 0), 0);
  const diyCount = logs.filter(l => l.is_diy === 1).length;
  const shopLogs = logs.filter(l => l.is_diy !== 1);
  const shopCost = shopLogs.reduce((sum, l) => sum + (l.cost || 0), 0);

  const byCategory = {};
  logs.forEach(l => { byCategory[l.category] = (byCategory[l.category] || 0) + (l.cost || 0); });
  const categories = Object.entries(byCategory).filter(([, amount]) => amount > 0).sort((a, b) => b[1] - a[1]);
  const topCategory = categories[0]?.[1] || 0;

  const remove = async (log) => {
    setNotice(null);
    try {
      const res = await apiFetch(`/api/maintenance/${log.id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error();
      refresh();
    } catch {
      setNotice('Could not delete that job. Try again.');
    }
  };

  const saved = () => {
    setForm(null);
    refresh();
  };

  const isPdf = receipt?.toLowerCase().endsWith('.pdf');

  return (
    <>
      <PageHero
        nav={nav}
        title="Service log"
        caption={`Spent on service, ${plural(logs.length, 'job', 'jobs')} logged`}
        value={fmtINR(total)}
        actions={
          <button type="button" className="btn btn-ink btn-sm" onClick={() => setForm({})}>
            <span>Log service</span>
          </button>
        }
        plate={
          <aside className="plate" aria-labelledby="quick-log">
            <h2 id="quick-log" className="plate-title">Quick log</h2>
            <div className="quick-grid">
              {QUICK_LOG.map((q, i) => (
                <button
                  key={q.label}
                  type="button"
                  className={`btn ${i === 0 ? 'btn-primary' : 'btn-ghost'}`}
                  onClick={() => setForm({ category: q.category })}
                >
                  <span>{q.label}</span>
                </button>
              ))}
            </div>
            <p className="plate-text">Opens the form with the job, today’s date and your odometer already filled in.</p>
          </aside>
        }
      />

      <div className="page-body">
        <div className="band">
          <section className="band-main" aria-labelledby="svc-where">
            <h2 id="svc-where" className="label-title">Where it went</h2>
            {categories.length ? (
              categories.map(([name, amount]) => (
                <div key={name} className="catbar">
                  <div className="catbar-head">
                    <span className="catbar-name">{name}</span>
                    <span className="catbar-amt">{fmtINR(amount)}</span>
                  </div>
                  <div className="catbar-track" aria-hidden="true">
                    <div className="catbar-fill" style={{ width: `${(amount / topCategory) * 100}%` }} />
                  </div>
                </div>
              ))
            ) : (
              <p className="section-note">Nothing spent on service yet.</p>
            )}
          </section>
          <section className="band-side" aria-labelledby="svc-diy">
            <span className="diy-num">{diyCount}</span>
            <h2 id="svc-diy" className="label-title">{diyCount === 1 ? 'job' : 'jobs'} done yourself</h2>
            <p className="lede">
              {shopLogs.length
                ? `The workshop did ${plural(shopLogs.length, 'job', 'jobs')} for ${fmtINR(shopCost)}.`
                : 'No workshop visits logged yet.'}
            </p>
          </section>
        </div>

        <section aria-labelledby="svc-log">
          <div className="section-head">
            <h2 id="svc-log" className="section-title">Log</h2>
            <p className="section-note">{logs.length ? `${plural(logs.length, 'job', 'jobs')}, newest first` : 'Nothing logged yet'}</p>
          </div>
          {notice && <p className="form-error" role="alert">{notice}</p>}
          {logs.length > 0 ? (
            <ul className="rule-list">
              {logs.map(log => (
                <li key={log.id}>
                  <div className="log-entry">
                    <div className="log-date">
                      <span className="log-day">{fmtDayMonth(log.date)}</span>
                      <span className="log-sub">{fmtYear(log.date)}, {fmtKm(log.odometer)}</span>
                    </div>
                    <div className="log-main">
                      <div className="log-title-row">
                        <h3 className="log-cat">{log.category}</h3>
                        <span className={`tag${log.is_diy === 1 ? ' tag-orange' : ''}`}>
                          <span>{log.is_diy === 1 ? 'DIY' : 'Workshop'}</span>
                        </span>
                      </div>
                      {log.description && <p className="log-desc">{log.description}</p>}
                    </div>
                    <div className="log-side">
                      <span className="log-cost">{fmtINR(log.cost)}</span>
                      <div className="log-actions">
                        {log.bill_path && (
                          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setReceipt(log.bill_path)}>
                            <span><ReceiptIndianRupee aria-hidden="true" />Receipt</span>
                          </button>
                        )}
                        <ConfirmDelete
                          label={`Delete ${log.category} on ${fmtDate(log.date)}${log.bill_path ? ' and its receipt' : ''}`}
                          onConfirm={() => remove(log)}
                        />
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="empty">
              <p className="empty-title">No services yet</p>
              <p className="section-note">Log oil changes, chain cleaning and workshop visits, with the bill if you have it.</p>
              <button type="button" className="btn btn-primary" onClick={() => setForm({})}><span>Log service</span></button>
            </div>
          )}
        </section>
      </div>

      <Sheet open={Boolean(form)} onClose={() => setForm(null)} title="Log service">
        <ServiceForm category={form?.category} currentOdo={currentOdo} onDone={saved} />
      </Sheet>

      <Sheet open={Boolean(receipt)} onClose={() => setReceipt(null)} title="Receipt" className="receipt-sheet">
        {receipt && (
          <div className="receipt-frame">
            {isPdf
              ? <iframe src={uploadUrl(receipt)} title="Receipt PDF" />
              : <img src={uploadUrl(receipt)} alt="Receipt" />}
          </div>
        )}
      </Sheet>
    </>
  );
}

export default MaintenanceLog;

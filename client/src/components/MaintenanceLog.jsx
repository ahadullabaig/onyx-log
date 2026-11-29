import React, { useEffect, useId, useRef, useState } from 'react';
import {
  CalendarCheck,
  CalendarDays,
  Check,
  Disc2,
  Droplet,
  Gauge,
  House,
  Link,
  Pencil,
  Plus,
  ReceiptIndianRupee,
  Store,
  Upload,
  Wrench
} from 'lucide-react';
import PageHero from './PageHero';
import Sheet from './Sheet';
import ConfirmDelete from './ConfirmDelete';
import Decal from './Decal';
import Chip from './Chip';
import { apiFetch, uploadUrl } from '../api';
import { suggestedTaskIds } from '../lib/links';
import { partIcon } from '../lib/icons';
import { fmtDate, fmtDayMonth, fmtINR, fmtKm, fmtYear, parseNum, todayLocal } from '../lib/format';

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
  { label: 'Chain lube', category: 'Chain Maintenance', Icon: Link },
  { label: 'Oil change', category: 'Engine Oil', Icon: Droplet },
  { label: 'Brake pads', category: 'Brake Pads', Icon: Disc2 },
  { label: 'Other', category: 'General Service', Icon: Plus }
];

const RECEIPT_TYPES = ['image/png', 'image/jpeg', 'image/jpg', 'application/pdf'];
const MAX_RECEIPT_BYTES = 10 * 1024 * 1024;

function deleteUpload(path) {
  return apiFetch(`/api/upload/${path.split('/').pop()}`, { method: 'DELETE' }).catch(() => {});
}

// Log a service, or edit one (entry). Receipts go up first (POST
// /api/upload) and are attached when the log is saved. Only a file uploaded in
// this sitting is ever deleted from here: if the form closes unsaved, or the
// rider removes it. A receipt already saved on the log is left alone until a
// save replaces or removes it (the server then deletes it).
function ServiceForm({ entry = null, category: presetCategory, tasks, currentOdo, onDone }) {
  const editing = Boolean(entry);
  const id = useId();
  const [date, setDate] = useState(entry?.date ?? todayLocal());
  const [odometer, setOdometer] = useState(entry ? String(entry.odometer) : currentOdo ? String(currentOdo) : '');
  const [category, setCategory] = useState(entry?.category ?? presetCategory ?? 'General Service');
  const [cost, setCost] = useState(entry?.cost ? String(entry.cost) : '');
  const [isDiy, setIsDiy] = useState(entry ? entry.is_diy === 1 : false);
  const [description, setDescription] = useState(entry?.description ?? '');
  const [billPath, setBillPath] = useState(entry?.bill_path ?? null);
  const [picks, setPicks] = useState(() => new Set(entry ? entry.taskIds : suggestedTaskIds(presetCategory ?? 'General Service', tasks)));
  const [picksTouched, setPicksTouched] = useState(editing);
  const [showAllJobs, setShowAllJobs] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  const fileInputRef = useRef(null);
  const uploadedRef = useRef(null); // file uploaded in this sitting, not yet saved
  const savedRef = useRef(false);
  const mountedRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (uploadedRef.current && !savedRef.current) deleteUpload(uploadedRef.current);
    };
  }, []);

  const changeCategory = (next) => {
    setCategory(next);
    // Keep suggesting the matching planner job until the rider picks their own.
    if (!picksTouched) setPicks(new Set(suggestedTaskIds(next, tasks)));
  };

  const togglePick = (taskId) => {
    setPicksTouched(true);
    setPicks(prev => {
      const next = new Set(prev);
      if (next.has(taskId)) next.delete(taskId);
      else next.add(taskId);
      return next;
    });
  };

  const upload = async (file) => {
    // Some systems report no type for PDFs, so fall back to the extension
    // (the server checks the extension too).
    if (!RECEIPT_TYPES.includes(file.type) && !(file.type === '' && /\.(png|jpe?g|pdf)$/i.test(file.name))) {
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
      if (uploadedRef.current) deleteUpload(uploadedRef.current);
      uploadedRef.current = filePath;
      setBillPath(filePath);
    } catch (err) {
      if (mountedRef.current) setError(err.message);
    } finally {
      if (mountedRef.current) setUploading(false);
    }
  };

  const removeReceipt = () => {
    if (billPath && billPath === uploadedRef.current) {
      deleteUpload(billPath);
      uploadedRef.current = null;
    }
    setBillPath(null);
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
      const res = await apiFetch(editing ? `/api/maintenance/${entry.id}` : '/api/maintenance', {
        method: editing ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          date,
          odometer: reading,
          category,
          cost: amount,
          isDiy,
          description: description.trim(),
          billPath,
          taskIds: [...picks]
        })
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

  const sortedTasks = [...tasks].sort((a, b) => a.task_name.localeCompare(b.task_name));
  // Collapsed, the picker lists only the ticked jobs; the full list is a tap away.
  const shownTasks = showAllJobs ? sortedTasks : sortedTasks.filter(t => picks.has(t.id));

  return (
    <form className="form" onSubmit={submit} noValidate>
      <div className="form-row">
        <div className="field">
          <label className="field-label" htmlFor={`${id}-date`}>Date</label>
          <input id={`${id}-date`} className="input" type="date" value={date} max={todayLocal()} onChange={e => setDate(e.target.value)} />
        </div>
        <div className="field">
          <label className="field-label" htmlFor={`${id}-odo`}>Odometer, km</label>
          <input id={`${id}-odo`} className="input input-lg" type="number" inputMode="numeric" min="0" step="1" value={odometer} onChange={e => setOdometer(e.target.value)} />
        </div>
      </div>

      <div className="form-row">
        <div className="field">
          <label className="field-label" htmlFor={`${id}-cat`}>Job</label>
          <select id={`${id}-cat`} className="input" value={category} onChange={e => changeCategory(e.target.value)}>
            {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            {!CATEGORIES.includes(category) && <option value={category}>{category}</option>}
          </select>
        </div>
        <div className="field">
          <label className="field-label" htmlFor={`${id}-cost`}>Cost, ₹</label>
          <input id={`${id}-cost`} className="input input-lg" type="number" inputMode="decimal" min="0" step="1" placeholder="0" value={cost} onChange={e => setCost(e.target.value)} />
        </div>
      </div>

      <div className="field">
        <span className="field-label" id={`${id}-who`}>Who did it</span>
        <div className="toggle-row" role="group" aria-labelledby={`${id}-who`}>
          <button type="button" className="btn btn-ghost" aria-pressed={!isDiy} onClick={() => setIsDiy(false)}><span>Workshop</span></button>
          <button type="button" className="btn btn-ghost" aria-pressed={isDiy} onClick={() => setIsDiy(true)}><span>I did it</span></button>
        </div>
      </div>

      {sortedTasks.length > 0 && (
        <fieldset className="picks">
          <legend className="field-label">Also tick off in the planner</legend>
          {shownTasks.length > 0 ? (
            <div className="picks-list">
              {shownTasks.map(task => {
                const JobIcon = partIcon(task.task_name);
                return (
                  <label key={task.id} className="pick">
                    <input type="checkbox" checked={picks.has(task.id)} onChange={() => togglePick(task.id)} />
                    {picks.has(task.id) ? <Check aria-hidden="true" /> : <JobIcon aria-hidden="true" />}
                    <span>{task.task_name}</span>
                  </label>
                );
              })}
            </div>
          ) : (
            <p className="field-hint">No planner jobs ticked.</p>
          )}
          <div>
            <button type="button" className="btn btn-ghost btn-sm" aria-expanded={showAllJobs} onClick={() => setShowAllJobs(v => !v)}>
              <span>{showAllJobs ? 'Show ticked jobs only' : `Choose from all ${sortedTasks.length} jobs`}</span>
            </button>
          </div>
          <p className="field-hint">A ticked job takes this service as its last done, unless it was done more recently.</p>
        </fieldset>
      )}

      <div className="field">
        <label className="field-label" htmlFor={`${id}-notes`}>Notes</label>
        <textarea id={`${id}-notes`} className="input" rows="3" placeholder="Parts used, what was fixed, anything to remember" value={description} onChange={e => setDescription(e.target.value)} />
      </div>

      <div className="field">
        <span className="field-label">Receipt</span>
        {billPath ? (
          <div className="upload-done">
            <Check aria-hidden="true" />
            <span>{billPath === uploadedRef.current ? 'Receipt attached' : 'Receipt saved with this job'}</span>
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
        {editing && entry.bill_path && !billPath && (
          <p className="field-hint">The saved receipt will be deleted when you save.</p>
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
          <span>{saving ? 'Saving…' : editing ? 'Save changes' : 'Save job'}</span>
        </button>
      </div>
    </form>
  );
}

function MaintenanceLog({ nav, logs, tasks = [], currentOdo, refresh }) {
  // While the sheet is open: { category } to log a new job, { entry } to edit one.
  const [form, setForm] = useState(null);
  const [receipt, setReceipt] = useState(null);
  const [notice, setNotice] = useState(null);

  const total = logs.reduce((sum, l) => sum + (l.cost || 0), 0);
  const diyLogs = logs.filter(l => l.is_diy === 1);
  const diyCost = diyLogs.reduce((sum, l) => sum + (l.cost || 0), 0);
  const shopLogs = logs.filter(l => l.is_diy !== 1);
  const shopCost = shopLogs.reduce((sum, l) => sum + (l.cost || 0), 0);
  const taskNames = new Map(tasks.map(t => [t.id, t.task_name]));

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
        caption="Spent on service"
        captionIcon={Wrench}
        value={fmtINR(total)}
        actions={
          <button type="button" className="btn btn-ink btn-sm" onClick={() => setForm({})}>
            <span><Plus aria-hidden="true" />Log service</span>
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
                  <span><q.Icon aria-hidden="true" />{q.label}</span>
                </button>
              ))}
            </div>
            <div className="chip-row">
              <span className="chip">Starts with</span>
              <Chip icon={CalendarCheck} tone="strong">today</Chip>
              <Chip icon={Gauge} tone="strong">{fmtKm(currentOdo)}</Chip>
            </div>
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
                    <span className="catbar-name"><Decal icon={partIcon(name)} size="xs" />{name}</span>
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
          <section className="band-side whoby" aria-labelledby="svc-who">
            <h2 id="svc-who" className="visually-hidden">Who did the work</h2>
            <div className="whoby-item">
              <span className="diy-num">{diyLogs.length}</span>
              <span className="whoby-label"><House aria-hidden="true" />done yourself</span>
              <span className="whoby-cost">{fmtINR(diyCost)}</span>
            </div>
            <div className="whoby-item">
              <span className="diy-num is-plain">{shopLogs.length}</span>
              <span className="whoby-label"><Store aria-hidden="true" />at the workshop</span>
              <span className="whoby-cost">{fmtINR(shopCost)}</span>
            </div>
          </section>
        </div>

        <section aria-labelledby="svc-log">
          <div className="section-head">
            <h2 id="svc-log" className="section-title">Log</h2>
          </div>
          {notice && <p className="form-error" role="alert">{notice}</p>}
          {logs.length > 0 ? (
            <ul className="rule-list">
              {logs.map(log => {
                const ticked = (log.taskIds || []).map(tid => taskNames.get(tid)).filter(Boolean);
                return (
                  <li key={log.id}>
                    <div className="log-entry">
                      <div className="log-date">
                        <span className="log-day">{fmtDayMonth(log.date)}</span>
                        <span className="log-sub">{fmtYear(log.date)}</span>
                      </div>
                      <Decal icon={partIcon(log.category)} />
                      <div className="log-main">
                        <h3 className="log-cat">{log.category}</h3>
                        <div className="chip-row">
                          {log.is_diy === 1
                            ? <Chip icon={House} tone="strong">DIY</Chip>
                            : <Chip icon={Store}>Workshop</Chip>}
                          <Chip icon={Gauge} label="Odometer">{fmtKm(log.odometer)}</Chip>
                        </div>
                        {log.description && <p className="log-desc">{log.description}</p>}
                        {ticked.length > 0 && (
                          <p className="log-links">
                            <CalendarDays aria-hidden="true" />
                            <span><span className="visually-hidden">Ticked off in the planner: </span><span aria-hidden="true">Ticked off: </span>{ticked.join(', ')}</span>
                          </p>
                        )}
                      </div>
                      <div className="log-side">
                        <span className={`log-cost${log.cost ? '' : ' is-zero'}`}>{fmtINR(log.cost)}</span>
                        <div className="log-actions">
                          {log.bill_path && (
                            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setReceipt(log.bill_path)}>
                              <span><ReceiptIndianRupee aria-hidden="true" />Receipt</span>
                            </button>
                          )}
                          <button
                            type="button"
                            className="icon-btn"
                            aria-label={`Edit ${log.category} on ${fmtDate(log.date)}`}
                            title="Edit"
                            onClick={() => setForm({ entry: log })}
                          >
                            <Pencil aria-hidden="true" />
                          </button>
                          <ConfirmDelete
                            label={`Delete ${log.category} on ${fmtDate(log.date)}${log.bill_path ? ' and its receipt' : ''}`}
                            onConfirm={() => remove(log)}
                          />
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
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

      <Sheet open={Boolean(form)} onClose={() => setForm(null)} title={form?.entry ? 'Edit service' : 'Log service'}>
        {form && (
          <ServiceForm entry={form.entry} category={form.category} tasks={tasks} currentOdo={currentOdo} onDone={saved} />
        )}
      </Sheet>

      <Sheet open={Boolean(receipt)} onClose={() => setReceipt(null)} title="Receipt" className="receipt-sheet">
        {receipt && (
          <>
            <div className="receipt-frame">
              {isPdf
                ? <iframe src={uploadUrl(receipt)} title="Receipt PDF" />
                : <img src={uploadUrl(receipt)} alt="Receipt" />}
            </div>
            {/* Phone browsers often won't draw a PDF inside a frame; open it in their own viewer. */}
            {isPdf && (
              <div className="form-actions">
                <a className="btn btn-ghost btn-sm" href={uploadUrl(receipt)} target="_blank" rel="noopener noreferrer">
                  <span>Open the PDF</span>
                </a>
              </div>
            )}
          </>
        )}
      </Sheet>
    </>
  );
}

export default MaintenanceLog;

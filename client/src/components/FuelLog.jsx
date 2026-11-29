import React, { useState } from 'react';
import { Pencil } from 'lucide-react';
import PageHero from './PageHero';
import FuelForm from './FuelForm';
import EconomyBars from './EconomyBars';
import ConfirmDelete from './ConfirmDelete';
import Sheet from './Sheet';
import { apiFetch } from '../api';
import { fuelSummary, versusAverage, TANK_LITRES } from '../lib/fuel';
import { fmtDate, fmtINR, fmtKm, fmtMonthYear, fmtNum, plural } from '../lib/format';

function EconomyCell({ log, isLatest }) {
  if (log.mileage != null) {
    return (
      <>
        <span className={`h-k-num${isLatest ? ' is-latest' : ''}`}>{log.mileage.toFixed(1)}</span>
        {log.isEstimated && <span className="h-k-note">est.</span>}
      </>
    );
  }
  if (log.full_tank !== 1) {
    return (
      <span className="tag tag-solid">
        <span>Top-up{log.carriedLiters ? `, ${fmtNum(log.carriedLiters, 1)} L carried` : ''}</span>
      </span>
    );
  }
  return <span className="h-k-note">First tank</span>;
}

function FuelLog({ nav, logs, average, isEstimated, currentOdo, refresh, intent }) {
  const [notice, setNotice] = useState(null);
  const [editing, setEditing] = useState(null);
  const summary = fuelSummary(logs);
  const avg = average || 0;
  const { best, latest, last, priceChange } = summary;

  const remove = async (log) => {
    setNotice(null);
    try {
      const res = await apiFetch(`/api/fuel/${log.id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error();
      refresh();
    } catch {
      setNotice('Could not delete that fill-up. Try again.');
    }
  };
  const shownTanks = Math.min(summary.withMileage.length, 12);

  return (
    <>
      <PageHero
        nav={nav}
        title="Fuel"
        caption={isEstimated ? 'Estimated average, from partial fills' : 'Average, full tank to full tank'}
        value={avg > 0 ? avg.toFixed(1) : '—'}
        unit="km/L"
        tall
        plate={
          <aside className="plate" aria-labelledby="fuel-form-title">
            <FuelForm logs={logs} average={avg} currentOdo={currentOdo} onSaved={refresh} autoFocus={intent === 'log'} />
          </aside>
        }
      />

      <div className="page-body">
        {(best || last) && (
          <div className="stats">
            {/* Estimates are running averages across all fills, not per-tank
                figures, so there is no best or latest tank to show. */}
            {isEstimated ? (
              <div className="stat">
                <span className="stat-value">{summary.fullCount}</span>
                <span className="stat-label">{summary.fullCount === 1 ? 'full tank logged' : 'full tanks logged'}</span>
                <span className="stat-note">Exact km/L needs at least two</span>
              </div>
            ) : (
              <>
                {best && (
                  <div className="stat">
                    <span className="stat-value">{best.mileage.toFixed(1)}</span>
                    <span className="stat-label">Best tank, km/L</span>
                    <span className="stat-note">At {fmtKm(best.odometer)}, {fmtDate(best.date)}</span>
                  </div>
                )}
                {latest && (
                  <div className="stat">
                    <span className="stat-value accent">{latest.mileage.toFixed(1)}</span>
                    <span className="stat-label">Latest tank, km/L</span>
                    <span className="stat-note">{avg > 0 ? versusAverage(latest.mileage, avg) : fmtDate(latest.date)}</span>
                  </div>
                )}
              </>
            )}
            {avg > 0 && (
              <div className="stat">
                <span className="stat-value">{fmtNum(avg * TANK_LITRES)}</span>
                <span className="stat-label">km on a full tank</span>
                <span className="stat-note">{TANK_LITRES} L at your average</span>
              </div>
            )}
            {last && (
              <div className="stat">
                <span className="stat-value">{fmtINR(last.price_per_liter)}</span>
                <span className="stat-label">a litre, last fill</span>
                <span className="stat-note">
                  {priceChange != null && Math.abs(priceChange) >= 0.05
                    ? `${priceChange > 0 ? 'Up' : 'Down'} ${Math.abs(priceChange).toFixed(1)}% since ${fmtMonthYear(summary.first.date)}`
                    : fmtDate(last.date)}
                </span>
              </div>
            )}
          </div>
        )}

        <section aria-labelledby="fuel-chart">
          <div className="section-head">
            <h2 id="fuel-chart" className="section-title">Tank by tank</h2>
            {summary.withMileage.length > 0 && (
              <p className="section-note">
                {summary.withMileage.length > shownTanks ? `The last ${shownTanks} tanks. ` : ''}
                Dashed line is your average. Orange is the latest.
                {summary.withMileage.some(l => l.isEstimated) ? ' Outlined bars are estimates from partial fills.' : ''}
              </p>
            )}
          </div>
          {summary.withMileage.length > 0 ? (
            <>
              <EconomyBars logs={summary.withMileage} average={avg} max={12} />
              <p className="bars-legend">Odometer in km. Top-up litres count toward the next full tank.</p>
            </>
          ) : (
            <div className="empty">
              <p className="empty-title">No km/L yet</p>
              <p className="section-note">
                Log a full tank, then the next one. Onyx divides the distance between them by the litres you put in.
              </p>
            </div>
          )}
        </section>

        <section aria-labelledby="fuel-history">
          <div className="section-head">
            <h2 id="fuel-history" className="section-title">History</h2>
            <p className="section-note">{logs.length ? `${plural(logs.length, 'fill-up', 'fill-ups')}, newest first` : 'Nothing logged yet'}</p>
          </div>
          {notice && <p className="form-error" role="alert">{notice}</p>}
          {logs.length > 0 && (
            <>
              <div className="history-head" aria-hidden="true">
                <span>Date</span><span>Odometer</span><span>Litres</span><span>Paid</span><span>A litre</span><span>km/L</span><span />
              </div>
              <ul>
                {logs.map(log => (
                  <li key={log.id} className="history-row">
                    <span className="h-date">{fmtDate(log.date)}</span>
                    <span className="h-odo">{fmtKm(log.odometer)}</span>
                    <span className="h-l">{fmtNum(log.liters, 2)} L</span>
                    <span className="h-paid">{fmtINR(log.total_cost)}</span>
                    <span className="h-price">{fmtINR(log.price_per_liter, 2)}</span>
                    <span className="h-k"><EconomyCell log={log} isLatest={latest?.id === log.id} /></span>
                    <span className="h-mobile-meta">{fmtKm(log.odometer)}, {fmtNum(log.liters, 2)} L, {fmtINR(log.total_cost)}</span>
                    <span className="h-actions">
                      <button type="button" className="icon-btn" aria-label={`Edit the fill-up on ${fmtDate(log.date)}`} title="Edit" onClick={() => setEditing(log)}>
                        <Pencil aria-hidden="true" />
                      </button>
                      <ConfirmDelete label={`Delete the fill-up on ${fmtDate(log.date)}`} onConfirm={() => remove(log)} />
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      </div>

      <Sheet open={Boolean(editing)} onClose={() => setEditing(null)} title="Edit fill-up">
        {editing && (
          <FuelForm
            logs={logs}
            entry={editing}
            average={avg}
            currentOdo={currentOdo}
            heading={false}
            onSaved={() => {
              setEditing(null);
              refresh();
            }}
          />
        )}
      </Sheet>
    </>
  );
}

export default FuelLog;

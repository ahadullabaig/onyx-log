import React from 'react';
import { barScale } from '../lib/fuel';
import { fmtNum } from '../lib/format';

// km/L for the most recent tanks as bars, scaled to the data, with the overall
// average as a dashed line. Outlined bars are estimates (partial fills only).
// The average's label sits in a gutter right of the bars so it can't land on
// a bar's value, which is common when every tank is close to the average.
// logs: entries that have a mileage, oldest first.
function EconomyBars({ logs, average = 0, max = 12 }) {
  const shown = logs.slice(-max);
  if (!shown.length) return null;

  const values = shown.map(l => l.mileage);
  const scale = barScale(average > 0 ? [...values, average] : values);
  const pct = (v) => `${(((v - scale.min) / (scale.max - scale.min)) * 100).toFixed(1)}%`;
  const lo = Math.min(...values).toFixed(1);
  const hi = Math.max(...values).toFixed(1);
  const gutter = average > 0 ? ' has-avg' : '';

  return (
    <div>
      <div
        className={`bars${gutter}`}
        role="img"
        aria-label={`Fuel economy for the last ${shown.length} tanks, from ${lo} to ${hi} km/L${average > 0 ? `, average ${average.toFixed(1)}` : ''}`}
      >
        {average > 0 && (
          <div className="bars-avg" style={{ bottom: pct(average) }}>
            <span>avg {average.toFixed(1)}</span>
          </div>
        )}
        {shown.map((log, i) => (
          <div
            key={log.id}
            className={`bar${i === shown.length - 1 ? ' is-latest' : ''}${log.isEstimated ? ' is-estimate' : ''}`}
          >
            <span className="bar-value">{log.mileage.toFixed(1)}</span>
            <div className="bar-fill" style={{ height: pct(log.mileage) }} />
          </div>
        ))}
      </div>
      <div className={`bars-x${gutter}`} aria-hidden="true">
        {shown.map(log => (
          <span key={log.id}>{fmtNum(log.odometer)}</span>
        ))}
      </div>
      <div className="bars-key">
        <span className="bars-key-item"><span className="key-swatch is-latest" />Latest</span>
        {average > 0 && <span className="bars-key-item"><span className="key-swatch is-avg" />Average</span>}
        {shown.some(l => l.isEstimated) && <span className="bars-key-item"><span className="key-swatch is-estimate" />Estimate</span>}
        <span className="bars-key-item is-axis">Odometer, km</span>
      </div>
    </div>
  );
}

export default EconomyBars;

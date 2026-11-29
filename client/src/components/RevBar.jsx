import React from 'react';

const SEGMENTS = 24;
const REDLINE = 20; // the last four segments are tinted like a tacho's redline

// How much of a job's interval is used, drawn as slanted segments like the
// bike's rev bar. Colour follows the job's status, not the percentage, so the
// bar never disagrees with the server's Due Soon rule.
// tone: 'over' (all orange), 'soon' (filled segments orange), 'unset' (outlines).
function RevBar({ percent = 0, tone, label }) {
  const clamped = Math.min(100, Math.max(0, percent || 0));
  const filled = tone === 'over' ? SEGMENTS : tone === 'unset' ? 0 : Math.round((clamped / 100) * SEGMENTS);

  return (
    <div className={`revbar${tone ? ` is-${tone}` : ''}`} role="img" aria-label={label}>
      {Array.from({ length: SEGMENTS }, (_, i) => (
        <span key={i} className={`revbar-seg${i < filled ? ' is-on' : ''}${i >= REDLINE ? ' is-red' : ''}`} />
      ))}
    </div>
  );
}

export default RevBar;

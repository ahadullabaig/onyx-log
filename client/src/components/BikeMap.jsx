import React from 'react';
import { partIcon } from '../lib/icons';

// Where each factory planner job is done on the bike, in the drawing's
// 920 × 520 units. Keyed by the factory name (server/db.js FACTORY_TASKS);
// custom jobs have no spot and stay in the lists only.
const SPOTS = {
  'Chain Clean & Lube': [300, 331],
  'Drive Chain & Sprocket Replacement': [200, 360],
  'Engine Oil & Oil Filter': [470, 395],
  'Brake Disc Inspection': [790, 331],
  'Brake Pad Inspection': [695, 323],
  'Brake Fluid Replacement': [636, 76],
  'Air Filter Replacement': [470, 205],
  'Battery Inspection': [380, 190],
  'Coolant Replacement': [622, 290],
  'Spark Plug Replacement': [582, 228],
  'Valve Clearance Check': [540, 176],
  'Fork Oil Replacement': [664, 150],
  'Fork Dust Boot Cleaning': [690, 216],
  'Bearing Play Check (Steering, Swingarm, Wheels)': [405, 318]
};
const W = 920;
const H = 520;

function toneOf(task) {
  if (task.status === 'Overdue' || task.status === 'Due Soon') return 'urgent';
  if (task.status === 'Unconfigured') return 'unset';
  return null;
}

function statusText(task) {
  if (task.status === 'Overdue') return task.late.text;
  if (task.status === 'Unconfigured') return 'no baseline yet';
  return `due in ${task.left.text}`;
}

// A side view of the bike, its frame in the livery orange.
function Bike() {
  return (
    <svg className="bikemap-art" viewBox={`0 0 ${W} ${H}`} fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <line x1="40" y1="470" x2="900" y2="470" stroke="#1f1f1f" strokeWidth="2" />
      <circle cx="200" cy="360" r="102" stroke="#262626" strokeWidth="16" />
      <circle cx="740" cy="360" r="102" stroke="#262626" strokeWidth="16" />
      <circle cx="200" cy="360" r="90" stroke="#6b6b6b" strokeWidth="3" />
      <circle cx="740" cy="360" r="90" stroke="#6b6b6b" strokeWidth="3" />
      <g stroke="#3a3a3a" strokeWidth="6">
        <line x1="200" y1="344" x2="200" y2="272" />
        <line x1="215.2" y1="355.1" x2="283.7" y2="332.8" />
        <line x1="209.4" y1="372.9" x2="251.7" y2="431.2" />
        <line x1="190.6" y1="372.9" x2="148.3" y2="431.2" />
        <line x1="184.8" y1="355.1" x2="116.3" y2="332.8" />
        <line x1="740" y1="344" x2="740" y2="272" />
        <line x1="755.2" y1="355.1" x2="823.7" y2="332.8" />
        <line x1="749.4" y1="372.9" x2="791.7" y2="431.2" />
        <line x1="730.6" y1="372.9" x2="688.3" y2="431.2" />
        <line x1="724.8" y1="355.1" x2="656.3" y2="332.8" />
      </g>
      <circle cx="740" cy="360" r="58" stroke="#a3a3a3" strokeWidth="4" />
      <circle cx="740" cy="360" r="48" stroke="#6b6b6b" strokeWidth="2" strokeDasharray="3 7" />
      <circle cx="200" cy="360" r="14" fill="#1c1c1c" stroke="#6b6b6b" strokeWidth="3" />
      <circle cx="740" cy="360" r="14" fill="#1c1c1c" stroke="#6b6b6b" strokeWidth="3" />
      <path d="M 676 270 Q 730 236 790 262" stroke="#3a3a3a" strokeWidth="8" />
      <line x1="405" y1="318" x2="200" y2="360" stroke="#6b6b6b" strokeWidth="22" />
      <line x1="405" y1="318" x2="200" y2="360" stroke="#1c1c1c" strokeWidth="16" />
      <circle cx="200" cy="360" r="36" stroke="#a3a3a3" strokeWidth="3" strokeDasharray="5 3" />
      <circle cx="400" cy="352" r="13" stroke="#a3a3a3" strokeWidth="3" />
      <line x1="400" y1="339" x2="200" y2="324" stroke="#a3a3a3" strokeWidth="3" strokeDasharray="2 3" />
      <line x1="400" y1="365" x2="200" y2="396" stroke="#a3a3a3" strokeWidth="3" strokeDasharray="2 3" />
      <line x1="350" y1="196" x2="300" y2="338" stroke="#a3a3a3" strokeWidth="10" />
      <path d="M 365 290 L 485 280 Q 560 282 572 332 L 572 372 Q 566 404 520 408 L 410 408 Q 368 404 362 368 Z" fill="#141414" stroke="#6b6b6b" strokeWidth="3" />
      <circle cx="455" cy="350" r="30" stroke="#3a3a3a" strokeWidth="3" />
      <path d="M 488 284 L 522 190 L 596 206 L 572 300 Z" fill="#141414" stroke="#6b6b6b" strokeWidth="3" />
      <path d="M 516 192 L 526 164 L 606 180 L 598 208 Z" fill="#1c1c1c" stroke="#6b6b6b" strokeWidth="3" />
      <path d="M 608 196 L 642 202 L 630 318 L 598 312 Z" fill="#1c1c1c" stroke="#6b6b6b" strokeWidth="3" />
      <g stroke="#3a3a3a" strokeWidth="2">
        <line x1="606" y1="226" x2="639" y2="226" />
        <line x1="604" y1="252" x2="637" y2="252" />
        <line x1="601" y1="278" x2="634" y2="278" />
        <line x1="600" y1="300" x2="632" y2="300" />
      </g>
      <path d="M 578 300 Q 600 380 560 420 L 400 424" stroke="#6b6b6b" strokeWidth="9" />
      <path d="M 310 404 L 400 408 L 396 438 L 318 436 Z" fill="#1c1c1c" stroke="#6b6b6b" strokeWidth="3" />
      <line x1="388" y1="380" x2="424" y2="380" stroke="#6b6b6b" strokeWidth="6" />
      <path d="M 452 164 L 340 180 L 250 150 L 180 118 L 196 140 L 330 198 L 430 198 Z" fill="#141414" stroke="#6b6b6b" strokeWidth="2" />
      <g stroke="#ff5a00" strokeWidth="5">
        <polyline points="640,126 574,146 507,166 440,186" />
        <polyline points="650,168 584,190 518,211 452,232" />
        <polyline points="640,126 650,168 574,146 584,190 507,166 518,211 440,186 452,232" />
        <line x1="440" y1="186" x2="405" y2="318" />
        <line x1="452" y1="232" x2="405" y2="318" />
        <line x1="440" y1="186" x2="250" y2="150" />
      </g>
      <path d="M 446 150 Q 468 108 540 98 L 604 98 Q 642 100 652 122 L 644 134 Q 600 146 526 152 L 452 162 Z" fill="#1c1c1c" stroke="#a3a3a3" strokeWidth="3" />
      <path d="M 448 140 L 452 162 L 336 176 L 326 158 Z" fill="#262626" stroke="#6b6b6b" strokeWidth="2" />
      <path d="M 330 158 L 334 174 L 262 150 L 254 134 Z" fill="#262626" stroke="#6b6b6b" strokeWidth="2" />
      <line x1="648" y1="96" x2="690" y2="216" stroke="#6b6b6b" strokeWidth="20" />
      <line x1="648" y1="96" x2="690" y2="216" stroke="#1c1c1c" strokeWidth="14" />
      <line x1="690" y1="216" x2="740" y2="360" stroke="#d4d4d4" strokeWidth="9" />
      <rect x="684" y="306" width="22" height="34" rx="4" fill="#1c1c1c" stroke="#d4d4d4" strokeWidth="3" transform="rotate(-40 695 323)" />
      <line x1="650" y1="96" x2="606" y2="82" stroke="#6b6b6b" strokeWidth="7" />
      <line x1="606" y1="82" x2="592" y2="78" stroke="#3a3a3a" strokeWidth="11" />
      <line x1="612" y1="88" x2="592" y2="96" stroke="#a3a3a3" strokeWidth="3" />
      <rect x="628" y="68" width="16" height="12" rx="2" fill="#1c1c1c" stroke="#a3a3a3" strokeWidth="2" />
      <path d="M 664 104 L 694 112 L 704 164 L 684 178 L 666 150 Z" fill="#1c1c1c" stroke="#a3a3a3" strokeWidth="3" />
      <line x1="676" y1="120" x2="690" y2="166" stroke="#e5e5e5" strokeWidth="3" />
    </svg>
  );
}

// Every factory job pinned where the work is done, coloured by status.
// tasks: the planner's groups from groupTasks (so each carries late/left).
// onPick(task): opens Mark done, or Set baseline for a job without one.
function BikeMap({ overdue, upcoming, unset, onPick }) {
  const pins = [...overdue, ...upcoming, ...unset].filter(task => SPOTS[task.task_name]);
  if (!pins.length) return null;

  const urgent = pins.filter(t => toneOf(t) === 'urgent').length;
  const blank = pins.filter(t => toneOf(t) === 'unset').length;
  const fine = pins.length - urgent - blank;

  return (
    <section className="bikemap only-desktop" aria-labelledby="plan-map">
      <div className="section-head">
        <h2 id="plan-map" className="section-title">Where it is due</h2>
      </div>
      <div className="bikemap-body">
        <div className="bikemap-figure">
          <Bike />
          {pins.map(task => {
            const [x, y] = SPOTS[task.task_name];
            const tone = toneOf(task);
            const Icon = partIcon(task.task_name);
            const label = `${task.task_name}, ${statusText(task)}`;
            // Labels on pins near either edge grow inward, so they stay on screen.
            const side = x / W > 0.6 ? ' is-end' : x / W < 0.3 ? ' is-start' : '';
            return (
              <button
                key={task.id}
                type="button"
                className={`pin${tone ? ` is-${tone}` : ''}${side}`}
                style={{ left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%` }}
                aria-label={label}
                data-label={label}
                onClick={() => onPick(task)}
              >
                <Icon aria-hidden="true" />
              </button>
            );
          })}
        </div>
        <ul className="bikemap-key">
          <li><span className="key-pin is-urgent" /><span className="bikemap-count accent">{urgent}</span>overdue or due soon</li>
          <li><span className="key-pin" /><span className="bikemap-count">{fine}</span>on track</li>
          {blank > 0 && <li><span className="key-pin is-unset" /><span className="bikemap-count muted">{blank}</span>no baseline yet</li>}
          <li className="bikemap-hint">Click a pin to mark that job done.</li>
        </ul>
      </div>
    </section>
  );
}

export default BikeMap;

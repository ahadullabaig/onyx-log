import React from 'react';
import { partIcon } from '../lib/icons';

// The drawing's coordinate box: the bike from its right side, front wheel on
// the right, in px of a 1920 × 1080 reference photo cropped to the bike.
const X0 = 290;
const Y0 = 110;
const W = 1340;
const H = 865;

// Where each factory planner job is done, in the drawing's coordinates. Keyed
// by the factory name (server/db.js FACTORY_TASKS); custom jobs have no spot
// and stay in the lists only. The chain is on the far side, so its pin sits on
// the chain run drawn dashed under the swingarm.
const SPOTS = {
  'Chain Clean & Lube': [720, 786],
  'Drive Chain & Sprocket Replacement': [531, 755],
  'Engine Oil & Oil Filter': [1070, 760],
  'Brake Disc Inspection': [1516, 703],
  'Brake Pad Inspection': [1334, 741],
  'Brake Fluid Replacement': [1188, 270],
  'Air Filter Replacement': [900, 480],
  'Battery Inspection': [780, 455],
  'Coolant Replacement': [1218, 620],
  'Spark Plug Replacement': [1140, 590],
  'Valve Clearance Check': [1080, 548],
  'Fork Oil Replacement': [1290, 469],
  'Fork Dust Boot Cleaning': [1343, 583],
  'Bearing Play Check (Steering, Swingarm, Wheels)': [918, 716]
};

const REAR = [531, 755];
const FRONT = [1423, 757];
const SHOCK_TOP = [888, 548];
const SHOCK_BOTTOM = [748, 648];

const rad = (deg) => (deg * Math.PI) / 180;
const r1 = (n) => Math.round(n * 10) / 10;

// Five split spokes: each spoke is two bars fanning out toward the rim.
function spokeLines([cx, cy], hub, rim) {
  const lines = [];
  for (let k = 0; k < 5; k++) {
    const a = rad(-72 + k * 72);
    for (const fan of [-5, 5]) {
      const b = rad(-72 + k * 72 + fan);
      lines.push([cx + hub * Math.cos(a), cy + hub * Math.sin(a), cx + rim * Math.cos(b), cy + rim * Math.sin(b)].map(r1));
    }
  }
  return lines;
}

// The rear shock's spring: bars across the shock body between its mounts.
function coilLines() {
  const [tx, ty] = SHOCK_TOP;
  const [bx, by] = SHOCK_BOTTOM;
  const len = Math.hypot(bx - tx, by - ty);
  const [ux, uy] = [(bx - tx) / len, (by - ty) / len];
  const [nx, ny] = [-uy, ux];
  return Array.from({ length: 9 }, (_, k) => {
    const t = 24 + k * 13;
    const [cx, cy] = [tx + ux * t, ty + uy * t];
    return [cx + nx * 16 - ux * 4, cy + ny * 16 - uy * 4, cx - nx * 16 + ux * 4, cy - ny * 16 + uy * 4].map(r1);
  });
}

const REAR_SPOKES = spokeLines(REAR, 30, 168);
const FRONT_SPOKES = spokeLines(FRONT, 28, 161);
const COILS = coilLines();

const lineProps = ([x1, y1, x2, y2]) => ({ x1, y1, x2, y2 });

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

// The bike from its right side, drawn in greys like the black bike it is, with
// the orange graphics on the tank shroud. An original line drawing: no logos.
function Bike() {
  return (
    <svg className="bikemap-art" viewBox={`${X0} ${Y0} ${W} ${H}`} fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <line x1="320" y1="958" x2="1620" y2="958" stroke="#1f1f1f" strokeWidth="3" />

      {/* Rear wheel and brake */}
      <circle cx="531" cy="755" r="192" stroke="#262626" strokeWidth="22" />
      <circle cx="531" cy="755" r="172" stroke="#6b6b6b" strokeWidth="3" />
      <g stroke="#333" strokeWidth="7">
        {REAR_SPOKES.map((l, i) => <line key={i} {...lineProps(l)} />)}
      </g>
      <circle cx="531" cy="755" r="88" stroke="#a3a3a3" strokeWidth="4" />
      <circle cx="531" cy="755" r="77" stroke="#6b6b6b" strokeWidth="3" strokeDasharray="4 9" />
      <circle cx="531" cy="755" r="26" fill="#1c1c1c" stroke="#6b6b6b" strokeWidth="3" />
      <rect x="546" y="650" width="34" height="52" rx="8" fill="#1c1c1c" stroke="#d4d4d4" strokeWidth="3" transform="rotate(25 563 676)" />

      {/* Front wheel, brake and fender */}
      <circle cx="1423" cy="757" r="184" stroke="#262626" strokeWidth="20" />
      <circle cx="1423" cy="757" r="165" stroke="#6b6b6b" strokeWidth="3" />
      <g stroke="#333" strokeWidth="7">
        {FRONT_SPOKES.map((l, i) => <line key={i} {...lineProps(l)} />)}
      </g>
      <circle cx="1423" cy="757" r="108" stroke="#a3a3a3" strokeWidth="4" />
      <circle cx="1423" cy="757" r="96" stroke="#6b6b6b" strokeWidth="3" strokeDasharray="4 9" />
      <circle cx="1423" cy="757" r="24" fill="#1c1c1c" stroke="#6b6b6b" strokeWidth="3" />
      <path d="M 1300 604 Q 1350 552 1432 547 Q 1496 547 1522 580" stroke="#3a3a3a" strokeWidth="12" />

      {/* Chain (far side), swingarm and the offset rear shock */}
      <line x1="925" y1="772" x2="560" y2="792" stroke="#6b6b6b" strokeWidth="3" strokeDasharray="3 5" />
      <path d="M 918 688 Q 800 692 700 708 Q 610 722 540 734 L 540 776 Q 620 786 700 776 Q 820 760 918 744 Z" fill="#1c1c1c" stroke="#6b6b6b" strokeWidth="3" />
      <line x1="748" y1="650" x2="762" y2="702" stroke="#6b6b6b" strokeWidth="8" />
      <line x1={SHOCK_TOP[0]} y1={SHOCK_TOP[1]} x2={SHOCK_BOTTOM[0]} y2={SHOCK_BOTTOM[1]} stroke="#4a4a4a" strokeWidth="16" />
      <g stroke="#e5e5e5" strokeWidth="6">
        {COILS.map((l, i) => <line key={i} {...lineProps(l)} />)}
      </g>

      {/* Engine, cylinder, radiator, exhaust, footpeg */}
      <path d="M 900 604 L 1010 590 Q 1100 594 1166 636 Q 1190 690 1176 760 Q 1160 800 1080 806 L 962 806 Q 910 796 900 760 Q 888 690 900 604 Z" fill="#141414" stroke="#6b6b6b" strokeWidth="3" />
      <circle cx="1003" cy="695" r="56" stroke="#3a3a3a" strokeWidth="4" />
      <circle cx="1003" cy="695" r="30" stroke="#3a3a3a" strokeWidth="3" />
      <path d="M 1048 604 L 1080 548 L 1172 560 L 1190 612 L 1168 652 Z" fill="#141414" stroke="#6b6b6b" strokeWidth="3" />
      <line x1="1086" y1="572" x2="1166" y2="582" stroke="#3a3a3a" strokeWidth="3" />
      <line x1="1078" y1="596" x2="1176" y2="608" stroke="#3a3a3a" strokeWidth="3" />
      <path d="M 1190 548 L 1252 558 L 1244 694 L 1186 684 Z" fill="#1c1c1c" stroke="#6b6b6b" strokeWidth="3" />
      <g stroke="#333" strokeWidth="2">
        <line x1="1192" y1="580" x2="1249" y2="588" />
        <line x1="1191" y1="610" x2="1248" y2="618" />
        <line x1="1189" y1="640" x2="1246" y2="648" />
        <line x1="1188" y1="668" x2="1245" y2="676" />
      </g>
      <path d="M 1186 650 Q 1236 708 1222 768 Q 1206 814 1120 816 L 1010 818" stroke="#6b6b6b" strokeWidth="18" />
      <path d="M 1186 650 Q 1236 708 1222 768 Q 1206 814 1120 816 L 1010 818" stroke="#1c1c1c" strokeWidth="11" />
      <path d="M 868 796 L 1012 800 L 1010 836 L 878 834 Z" fill="#1c1c1c" stroke="#6b6b6b" strokeWidth="3" />
      <line x1="872" y1="772" x2="934" y2="772" stroke="#6b6b6b" strokeWidth="9" />

      {/* Trellis frame: black on the bike, mid grey here so it shows */}
      <g stroke="#4a4a4a" strokeWidth="7">
        <polyline points="1180,538 912,562" />
        <polyline points="1160,604 930,616" />
        <polyline points="1180,538 1160,604 1113,544 1103,607 1046,550 1045,610 979,556 988,613 912,562 930,616" />
        <line x1="912" y1="562" x2="918" y2="716" />
        <line x1="930" y1="616" x2="918" y2="716" />
      </g>

      {/* Tail, plate holder, side panel and the stepped seats */}
      <path d="M 498 398 L 334 440 L 306 532" stroke="#3a3a3a" strokeWidth="7" />
      <rect x="318" y="432" width="22" height="16" rx="3" fill="#1c1c1c" stroke="#6b6b6b" strokeWidth="2" />
      <path d="M 470 352 L 560 372 L 640 390 L 710 404 L 880 432 L 912 520 L 860 526 L 720 476 L 610 434 L 500 400 Z" fill="#141414" stroke="#6b6b6b" strokeWidth="3" />
      <path d="M 462 322 Q 520 312 600 316 L 676 322 Q 698 328 702 344 L 702 392 L 640 388 L 560 370 L 470 350 Q 456 340 462 322 Z" fill="#262626" stroke="#6b6b6b" strokeWidth="3" />
      <path d="M 702 394 Q 800 396 880 414 Q 904 420 908 434 L 880 440 Q 790 428 702 424 Z" fill="#262626" stroke="#6b6b6b" strokeWidth="3" />

      {/* Tank and shroud, with the orange graphics */}
      <path d="M 900 406 Q 930 330 1000 298 Q 1070 282 1140 288 Q 1182 296 1214 330 L 1250 372 L 1258 410 L 1240 430 L 1150 520 L 1060 548 L 940 530 L 910 470 Z" fill="#1c1c1c" stroke="#a3a3a3" strokeWidth="3" />
      <path d="M 1150 392 L 1258 410 L 1318 470 L 1380 548 L 1310 546 L 1220 520 L 1150 520 L 1120 470 Z" fill="#141414" stroke="#6b6b6b" strokeWidth="3" />
      <path d="M 960 330 Q 1050 296 1150 302" stroke="#3a3a3a" strokeWidth="3" />
      <path d="M 1168 404 L 1262 422 L 1276 438 L 1180 420 Z" fill="#ff5a00" />
      <path d="M 1196 448 L 1306 476 L 1320 494 L 1208 464 Z" fill="#ff5a00" />
      <path d="M 1270 506 L 1352 528 L 1364 546 L 1280 522 Z" fill="#ff5a00" />

      {/* Fork, clamp, bars, mirror and the split headlight */}
      <line x1="1212" y1="300" x2="1343" y2="583" stroke="#6b6b6b" strokeWidth="38" />
      <line x1="1212" y1="300" x2="1343" y2="583" stroke="#1c1c1c" strokeWidth="30" />
      <line x1="1343" y1="583" x2="1382" y2="668" stroke="#d4d4d4" strokeWidth="16" />
      <line x1="1382" y1="668" x2="1423" y2="757" stroke="#2e2e2e" strokeWidth="26" />
      <circle cx="1384" cy="694" r="7" fill="#ff5a00" />
      <rect x="1318" y="702" width="32" height="78" rx="8" fill="#1c1c1c" stroke="#d4d4d4" strokeWidth="3" transform="rotate(-18 1334 741)" />
      <line x1="1192" y1="300" x2="1236" y2="300" stroke="#3a3a3a" strokeWidth="14" />
      <line x1="1206" y1="292" x2="1150" y2="276" stroke="#6b6b6b" strokeWidth="10" />
      <line x1="1150" y1="276" x2="1126" y2="270" stroke="#2e2e2e" strokeWidth="18" />
      <line x1="1170" y1="286" x2="1134" y2="302" stroke="#a3a3a3" strokeWidth="4" />
      <rect x="1176" y="262" width="24" height="16" rx="3" fill="#1c1c1c" stroke="#a3a3a3" strokeWidth="2" />
      <path d="M 1198 292 Q 1186 230 1170 176 L 1158 130" stroke="#6b6b6b" strokeWidth="7" />
      <path d="M 1108 152 L 1150 140 L 1158 190 L 1118 202 Z" fill="#262626" stroke="#a3a3a3" strokeWidth="3" />
      <path d="M 1238 338 L 1300 352 L 1360 380 L 1398 412 L 1416 458 L 1384 474 L 1330 466 L 1282 438 L 1252 398 Z" fill="#1c1c1c" stroke="#a3a3a3" strokeWidth="3" />
      <path d="M 1362 394 L 1404 444" stroke="#e5e5e5" strokeWidth="4" />
      <path d="M 1340 428 L 1384 462" stroke="#a3a3a3" strokeWidth="3" />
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
            const left = (x - X0) / W;
            const top = (y - Y0) / H;
            const tone = toneOf(task);
            const Icon = partIcon(task.task_name);
            const label = `${task.task_name}, ${statusText(task)}`;
            // Labels on pins near either edge grow inward, so they stay on screen.
            const side = left > 0.6 ? ' is-end' : left < 0.3 ? ' is-start' : '';
            return (
              <button
                key={task.id}
                type="button"
                className={`pin${tone ? ` is-${tone}` : ''}${side}`}
                style={{ left: `${left * 100}%`, top: `${top * 100}%` }}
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

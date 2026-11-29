import React from 'react';
import { CircleDot, Cog, Droplets, Lightbulb } from 'lucide-react';
import PageHero from './PageHero';
import Decal from './Decal';
import { partIcon } from '../lib/icons';

const SPEC_GROUPS = [
  {
    title: 'Engine',
    Icon: Cog,
    items: [
      { value: '249.07 cc', label: 'Displacement' },
      { value: 'DOHC single', label: 'Single cylinder, 4-stroke, liquid-cooled' },
      { value: '72 × 61.1 mm', label: 'Bore and stroke' },
      { value: '12.5:1', label: 'Compression ratio' },
      { value: '6-speed', label: 'Quickshifter+ and slipper clutch' }
    ]
  },
  {
    title: 'Fluids',
    Icon: Droplets,
    items: [
      { value: '1.2 L', label: 'Engine oil, with a filter change' },
      { value: '15W-50', label: 'Semi-synthetic, JASO MA2' },
      { value: 'M3.0', label: 'Motorex coolant, OAT' },
      { value: '15 L', label: 'Fuel tank, about 2.0 L reserve' },
      { value: 'DOT 4', label: 'Brake fluid, or DOT 5.1' }
    ]
  },
  {
    title: 'Tyres and chain',
    Icon: CircleDot,
    items: [
      { value: '110/70 R17', label: 'Front tyre, radial' },
      { value: '150/60 R17', label: 'Rear tyre, radial' },
      { value: '29 psi', label: 'Front pressure, 2.0 bar, solo or two-up' },
      { value: '32 psi', label: 'Rear pressure, 2.2 bar, solo or two-up' },
      { value: '5–7 mm', label: 'Chain slack, pushed up toward the swingarm behind the chain slider' }
    ]
  }
];

// Tightening torques in Nm, grouped by the job you'd be doing.
const TORQUES = [
  {
    job: 'Oil change',
    rows: [
      { part: 'Engine oil drain plug', thread: 'M24 × 1.5', nm: '12.5' },
      { part: 'Small oil screen plug', thread: 'M17 × 1.5', nm: '11' },
      { part: 'Oil filter cover screws', thread: 'M6', nm: '9' },
      { part: 'Oil level sight glass screw', thread: 'Sight glass', nm: '10' }
    ]
  },
  {
    job: 'Wheels and chain',
    rows: [
      { part: 'Rear axle nut', thread: 'M16', nm: '100' },
      { part: 'Front axle bolt', thread: 'M24', nm: '45' },
      { part: 'Chain tensioner locknuts', thread: 'M8', nm: '16' }
    ]
  },
  {
    job: 'Brakes',
    rows: [
      { part: 'Front brake caliper bolts', thread: 'M8', nm: '29' },
      { part: 'Rear brake caliper bracket bolt', thread: 'M10', nm: '45' }
    ]
  },
  {
    job: 'Ignition',
    rows: [{ part: 'Spark plug', thread: 'M10 × 1', nm: '11' }]
  }
];

const MOST_USED = [
  { part: 'Oil drain plug', nm: '12.5', job: 'Oil change' },
  { part: 'Rear axle nut', nm: '100', job: 'Tires' },
  { part: 'Chain locknuts', nm: '16', job: 'Chain Maintenance' }
];

function SpecsSheet({ nav }) {
  return (
    <>
      <PageHero
        nav={nav}
        title="Specs"
        caption="Peak power at 9,250 rpm. 25 Nm of torque at 7,250 rpm."
        value="31"
        unit="PS"
        plate={
          <aside className="plate" aria-labelledby="specs-plate">
            <h2 id="specs-plate" className="plate-title">Most used torques</h2>
            <div>
              {MOST_USED.map(t => (
                <div key={t.part} className="plate-row">
                  <span className="plate-row-name"><Decal icon={partIcon(t.job)} size="xs" />{t.part}</span>
                  <span className="plate-row-value">{t.nm}<small>Nm</small></span>
                </div>
              ))}
            </div>
          </aside>
        }
      />

      <div className="page-body">
        <div className="spec-groups">
          {SPEC_GROUPS.map(group => (
            <section key={group.title} aria-labelledby={`spec-${group.title}`}>
              <div className="section-head">
                <h2 id={`spec-${group.title}`} className="label-title with-decal"><Decal icon={group.Icon} size="sm" />{group.title}</h2>
              </div>
              <dl>
                {group.items.map(item => (
                  <div key={item.label} className="spec-item">
                    <dt className="spec-value">{item.value}</dt>
                    <dd className="spec-label">{item.label}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>

        <section aria-labelledby="specs-torque">
          <div className="section-head">
            <h2 id="specs-torque" className="section-title">Tightening torques</h2>
            <p className="section-note">All values in Nm</p>
          </div>
          <div className="torque-groups">
            {TORQUES.map(group => (
              <div key={group.job}>
                <h3 className="torque-job"><Decal icon={partIcon(group.job)} size="xs" />{group.job}</h3>
                {group.rows.map(row => (
                  <div key={row.part} className="torque-row">
                    <span className="torque-part">
                      <strong>{row.part}</strong>
                      <span>{row.thread}</span>
                    </span>
                    <span className="torque-nm">{row.nm}</span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </section>

        <section className="tipband" aria-labelledby="specs-tip">
          <h2 id="specs-tip" className="tipband-title"><Lightbulb aria-hidden="true" />Oil change tip</h2>
          <p>Fit a new copper washer on the drain plug, and wipe fresh oil on the new filter’s O-ring before you torque anything down.</p>
        </section>
      </div>
    </>
  );
}

export default SpecsSheet;

import React, { useState } from 'react';
import { CalendarClock, CircleCheck, Fuel, Gauge, Plus, Route, Timer, Trophy, Wrench } from 'lucide-react';
import PageHero from './PageHero';
import EconomyBars from './EconomyBars';
import OdometerSheet from './OdometerSheet';
import Decal from './Decal';
import RevBar from './RevBar';
import Chip from './Chip';
import JobRow from './JobRow';
import { CompleteTaskSheet } from './TaskSheets';
import { groupTasks } from '../lib/jobs';
import { partIcon } from '../lib/icons';
import { fuelSummary } from '../lib/fuel';
import { fmtINR, plural } from '../lib/format';

// The plate lists at most this many overdue jobs; the rest are a count.
const PLATE_JOBS = 2;

function Dashboard({ nav, data, fuelLogs, maintLogs, plannerData, refresh }) {
  const [odoOpen, setOdoOpen] = useState(false);
  const [completing, setCompleting] = useState(null);

  const tasks = plannerData?.tasks || [];
  const { overdue, upcoming, unset } = groupTasks(tasks);
  const fuel = fuelSummary(fuelLogs);
  const avg = data.averageMileage || 0;

  const totalCost = data.totalFuelCost + data.totalMaintenanceCost;
  const perKm = data.currentOdometer > 0 ? totalCost / data.currentOdometer : 0;
  const fuelShare = totalCost > 0 ? Math.round((data.totalFuelCost / totalCost) * 100) : 0;

  const worst = overdue[0];
  const next = upcoming[0];

  let plate;
  if (worst) {
    const more = overdue.length - PLATE_JOBS;
    plate = (
      <aside className="plate" aria-labelledby="dash-plate">
        <div className="plate-big">
          <span className="plate-big-num">{overdue.length}</span>
          <h2 id="dash-plate" className="plate-big-label">{overdue.length === 1 ? 'job overdue' : 'jobs overdue'}</h2>
        </div>
        <ul className="plate-jobs">
          {overdue.slice(0, PLATE_JOBS).map(task => (
            <li key={task.id}>
              <Decal icon={partIcon(task.task_name)} tone="urgent" size="xs" />
              <span className="plate-job-name">{task.task_name}</span>
              <span className="plate-job-late">{task.late.text}</span>
            </li>
          ))}
        </ul>
        {more > 0 && <span className="field-hint">and {more} more</span>}
        <div>
          <a className="btn btn-ghost btn-sm" href="#overdue"><span>See what is due</span></a>
        </div>
      </aside>
    );
  } else if (next) {
    const soon = next.status === 'Due Soon';
    const AltIcon = next.left.unit === 'km' ? CalendarClock : Route;
    plate = (
      <aside className="plate" aria-labelledby="dash-plate">
        <span className="plate-kicker"><CircleCheck aria-hidden="true" />Nothing overdue, next up</span>
        <div className="plate-job">
          <Decal icon={partIcon(next.task_name)} tone={soon ? 'urgent' : undefined} size="sm" />
          <h2 id="dash-plate" className="plate-name">{next.task_name}</h2>
        </div>
        <RevBar percent={next.consumedPercent} tone={soon ? 'soon' : undefined} label={`${next.consumedPercent}% of its interval used`} />
        <div className="plate-foot">
          <span className="plate-row-value">{next.left.num}<small>{next.left.unit}</small></span>
          {next.left.alt && <Chip icon={AltIcon}>or {next.left.alt}</Chip>}
        </div>
      </aside>
    );
  } else if (tasks.length) {
    plate = (
      <aside className="plate" aria-labelledby="dash-plate">
        <span className="plate-kicker"><Timer aria-hidden="true" />Planner not set up</span>
        <h2 id="dash-plate" className="plate-name">Tell Onyx when jobs were last done</h2>
        <div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => nav.go('planner')}><span>Open planner</span></button>
        </div>
      </aside>
    );
  }

  const done = () => {
    setOdoOpen(false);
    setCompleting(null);
    refresh();
  };

  return (
    <>
      <PageHero
        nav={nav}
        title="Dashboard"
        caption="Kilometres on the clock"
        value={String(data.currentOdometer)}
        actions={
          <>
            <button type="button" className="btn btn-ink-outline btn-sm" onClick={() => setOdoOpen(true)}>
              <span>Update odometer</span>
            </button>
            <button type="button" className="btn btn-ink btn-sm only-desktop" onClick={() => nav.go('fuel', 'log')}>
              <span>Log fuel</span>
            </button>
          </>
        }
        plate={plate}
      />

      <div className="page-body">
        <button type="button" className="btn btn-primary btn-block only-phone" onClick={() => nav.go('fuel', 'log')}>
          <span><Fuel aria-hidden="true" />Log fuel</span>
        </button>

        {overdue.length > 0 && (
          <section id="overdue" aria-labelledby="dash-overdue">
            <div className="section-head">
              <h2 id="dash-overdue" className="section-title">Overdue</h2>
            </div>
            <ul className="rule-list is-urgent">
              {overdue.map(task => (
                <li key={task.id}>
                  <JobRow task={task} onDone={setCompleting} />
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="band">
          <section className="band-main" aria-labelledby="dash-fuel">
            <h2 id="dash-fuel" className="label-title">Fuel</h2>
            {avg > 0 ? (
              <>
                <div className="figure-row">
                  <span className="figure-num">{avg.toFixed(1)}</span>
                  <span className="figure-unit">km/L average{data.isEstimatedMileage ? ', estimated' : ''}</span>
                </div>
                {data.isEstimatedMileage ? (
                  <p className="bars-legend">An estimate from partial fills. Exact km/L needs at least two full tanks.</p>
                ) : fuel.best && fuel.latest && (
                  <div className="chip-row">
                    <Chip icon={Trophy} label="Best tank,">{fuel.best.mileage.toFixed(1)} best</Chip>
                    <Chip icon={Gauge} label="Latest tank,">{fuel.latest.mileage.toFixed(1)} latest</Chip>
                  </div>
                )}
                <EconomyBars logs={fuel.withMileage} average={avg} max={9} />
              </>
            ) : (
              <div className="empty">
                <p className="empty-title">No km/L yet</p>
                <p className="section-note">Log two fill-ups and Onyx works out your fuel economy.</p>
                <button type="button" className="btn btn-primary" onClick={() => nav.go('fuel', 'log')}><span>Log fuel</span></button>
              </div>
            )}
          </section>

          <section className="band-side" aria-labelledby="dash-money">
            <h2 id="dash-money" className="label-title">Money</h2>
            <div className="figure-row">
              <span className="figure-num is-medium">{fmtINR(totalCost)}</span>
              {perKm > 0 && <Chip icon={Route} tone="accent">{fmtINR(perKm, 2)} a km</Chip>}
            </div>
            {totalCost > 0 && (
              <>
                <div className="split" aria-hidden="true">
                  <div className="split-a" style={{ width: `${fuelShare}%` }} />
                  <div className="split-b" style={{ width: `${100 - fuelShare}%` }} />
                </div>
                <div className="split-legend">
                  <Chip icon={Fuel} label="Fuel" tone="strong">{fmtINR(data.totalFuelCost)}, {fuelShare}%</Chip>
                  <Chip icon={Wrench} label="Service" tone="accent">{fmtINR(data.totalMaintenanceCost)}, {100 - fuelShare}%</Chip>
                </div>
              </>
            )}
            <div className="chip-row">
              <Chip icon={Fuel}>{plural(data.fuelEntriesCount, 'fill-up', 'fill-ups')}</Chip>
              <Chip icon={Wrench}>{plural(maintLogs.length, 'service', 'services')}</Chip>
            </div>
          </section>
        </div>

        {(upcoming.length > 0 || unset.length > 0) && (
          <section aria-labelledby="dash-next">
            <div className="section-head">
              <h2 id="dash-next" className="label-title">Coming up</h2>
            </div>
            <div className="upnext">
              {upcoming.slice(0, 3).map(task => {
                const soon = task.status === 'Due Soon';
                return (
                  <div key={task.id} className="upnext-item">
                    <div className="upnext-head">
                      <Decal icon={partIcon(task.task_name)} tone={soon ? 'urgent' : undefined} size="sm" />
                      <span className={`upnext-num${soon ? ' accent' : ''}`}>{task.left.num}</span>
                      <span className="upnext-unit">{task.left.unit}</span>
                    </div>
                    <span className="upnext-name">{task.task_name}</span>
                    <div className="chip-row">
                      {soon && <span className="tag tag-orange"><span><Timer aria-hidden="true" />Due soon</span></span>}
                      {task.left.alt && <Chip icon={task.left.unit === 'km' ? CalendarClock : Route}>or {task.left.alt}</Chip>}
                    </div>
                  </div>
                );
              })}
              {unset.length > 0 && (
                <div className="callout">
                  <p className="callout-text">
                    {unset.length === 1 ? '1 job needs a baseline' : `${unset.length} jobs need a baseline`}
                  </p>
                  <button type="button" className="btn btn-ink" onClick={() => nav.go('planner')}><span><Plus aria-hidden="true" />Set baselines</span></button>
                </div>
              )}
            </div>
          </section>
        )}
      </div>

      <OdometerSheet open={odoOpen} current={data.currentOdometer} onClose={() => setOdoOpen(false)} onDone={done} />
      <CompleteTaskSheet task={completing} currentOdo={data.currentOdometer} onClose={() => setCompleting(null)} onDone={done} />
    </>
  );
}

export default Dashboard;

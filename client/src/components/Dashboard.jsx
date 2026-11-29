import React, { useState } from 'react';
import { Fuel } from 'lucide-react';
import PageHero from './PageHero';
import EconomyBars from './EconomyBars';
import OdometerSheet from './OdometerSheet';
import { CompleteTaskSheet } from './TaskSheets';
import { groupTasks, intervalText, lastDoneText } from '../lib/jobs';
import { fuelSummary } from '../lib/fuel';
import { fmtINR, fmtNum, plural } from '../lib/format';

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
    plate = (
      <aside className="plate" aria-labelledby="dash-plate">
        <div className="plate-big">
          <span className="plate-big-num">{overdue.length}</span>
          <h2 id="dash-plate" className="plate-big-label">{overdue.length === 1 ? 'job overdue' : 'jobs overdue'}</h2>
        </div>
        <p className="plate-text">{worst.task_name} is the most overdue, {worst.late.text}.</p>
        <div>
          <a className="btn btn-ghost btn-sm" href="#overdue"><span>See what is due</span></a>
        </div>
      </aside>
    );
  } else if (next) {
    plate = (
      <aside className="plate" aria-labelledby="dash-plate">
        <span className="plate-kicker">Nothing overdue</span>
        <h2 id="dash-plate" className="plate-name">{next.task_name} is next</h2>
        <p className="plate-text">
          Due in {next.left.text}{next.left.alt ? ', whichever comes first' : ''}.
        </p>
      </aside>
    );
  } else if (tasks.length) {
    plate = (
      <aside className="plate" aria-labelledby="dash-plate">
        <span className="plate-kicker">Planner not set up</span>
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
              <p className="section-note">Most overdue first</p>
            </div>
            <ul className="rule-list is-urgent">
              {overdue.map(task => (
                <li key={task.id}>
                  <div className="job">
                    <div className="job-main">
                      <span className="job-name">{task.task_name}</span>
                      <span className="job-meta">{lastDoneText(task)}. {intervalText(task)}.</span>
                    </div>
                    <div className="job-figure">
                      <span className="job-num accent">{task.late.num}</span>
                      <span className="job-unit">{task.late.unit}</span>
                    </div>
                    <div className="job-actions">
                      <button type="button" className="btn btn-primary" onClick={() => setCompleting(task)}>
                        <span>Mark done</span>
                      </button>
                    </div>
                  </div>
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
                  <p className="bars-legend">
                    Best tank {fuel.best.mileage.toFixed(1)} km/L at {fmtNum(fuel.best.odometer)} km. Latest {fuel.latest.mileage.toFixed(1)} km/L.
                  </p>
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
            <span className="figure-num is-medium">{fmtINR(totalCost)}</span>
            <p className="lede">
              spent on Onyx so far.
              {perKm > 0 && (
                <> That is <span className="accent">{fmtINR(perKm, 2)}</span> for every kilometre.</>
              )}
            </p>
            {totalCost > 0 && (
              <>
                <div className="split" aria-hidden="true">
                  <div className="split-a" style={{ width: `${fuelShare}%` }} />
                  <div className="split-b" style={{ width: `${100 - fuelShare}%` }} />
                </div>
                <div className="split-legend">
                  <span><strong>Fuel</strong> {fmtINR(data.totalFuelCost)}, {fuelShare}%</span>
                  <span><strong className="accent">Service</strong> {fmtINR(data.totalMaintenanceCost)}, {100 - fuelShare}%</span>
                </div>
              </>
            )}
            <p className="section-note">
              {plural(data.fuelEntriesCount, 'fill-up', 'fill-ups')} and {plural(maintLogs.length, 'service', 'services')} logged.
            </p>
          </section>
        </div>

        {(upcoming.length > 0 || unset.length > 0) && (
          <section aria-labelledby="dash-next">
            <div className="section-head">
              <h2 id="dash-next" className="label-title">Coming up</h2>
            </div>
            <div className="upnext">
              {upcoming.slice(0, 3).map(task => (
                <div key={task.id} className="upnext-item">
                  <span className="upnext-num">{task.left.num}</span>
                  <span className="upnext-unit">{task.left.unit}{task.status === 'Due Soon' ? ', due soon' : ''}</span>
                  <span className="upnext-name">{task.task_name}{task.left.alt ? `, or ${task.left.alt}` : ''}</span>
                </div>
              ))}
              {unset.length > 0 && (
                <div className="callout">
                  <p className="callout-text">
                    {unset.length === 1 ? '1 job has' : `${unset.length} jobs have`} no baseline yet. Set each one once and Onyx tracks it from then on.
                  </p>
                  <button type="button" className="btn btn-ink" onClick={() => nav.go('planner')}><span>Set baselines</span></button>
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

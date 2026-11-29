import React, { useState } from 'react';
import { CalendarClock, Pencil, Plus, Repeat, Route, Timer } from 'lucide-react';
import PageHero from './PageHero';
import Decal from './Decal';
import RevBar from './RevBar';
import Chip from './Chip';
import JobRow from './JobRow';
import BikeMap from './BikeMap';
import { CompleteTaskSheet, TaskEditSheet } from './TaskSheets';
import { groupTasks, intervalShort } from '../lib/jobs';
import { partIcon } from '../lib/icons';

function EditButton({ task, onEdit }) {
  return (
    <button type="button" className="icon-btn is-boxed" aria-label={`Edit ${task.task_name}`} title="Edit" onClick={() => onEdit(task)}>
      <Pencil aria-hidden="true" />
    </button>
  );
}

function MaintenancePlanner({ nav, data, currentOdo, refresh }) {
  const tasks = data?.tasks || [];
  const { overdue, upcoming, unset } = groupTasks(tasks);
  const [completing, setCompleting] = useState(null);
  // null: closed; { task: null } adds a job; { task } edits one.
  const [editing, setEditing] = useState(null);

  const next = upcoming[0];
  const done = () => {
    setCompleting(null);
    setEditing(null);
    refresh();
  };
  const edit = (task) => setEditing({ task });

  let plate = null;
  if (next) {
    const soon = next.status === 'Due Soon';
    const AltIcon = next.left.unit === 'km' ? CalendarClock : Route;
    plate = (
      <aside className="plate" aria-labelledby="plan-next">
        <span className="plate-kicker"><Timer aria-hidden="true" />{overdue.length ? 'Next up, after the overdue jobs' : 'Next up'}</span>
        <div className="plate-job">
          <Decal icon={partIcon(next.task_name)} tone={soon ? 'urgent' : undefined} size="sm" />
          <h2 id="plan-next" className="plate-name">{next.task_name}</h2>
        </div>
        <RevBar
          percent={next.consumedPercent}
          tone={soon ? 'soon' : undefined}
          label={`${next.consumedPercent}% of its interval used`}
        />
        <div className="plate-foot">
          <span className="plate-row-value">{next.left.num}<small>{next.left.unit}</small></span>
          {next.left.alt && <Chip icon={AltIcon}>or {next.left.alt}</Chip>}
        </div>
      </aside>
    );
  }

  return (
    <>
      <PageHero
        nav={nav}
        title="Planner"
        value={String(overdue.length)}
        side={`${overdue.length === 1 ? 'job' : 'jobs'} overdue\nout of ${tasks.length}`}
        actions={
          <button type="button" className="btn btn-ink btn-sm" onClick={() => setEditing({ task: null })}>
            <span><Plus aria-hidden="true" />Add a job</span>
          </button>
        }
        plate={plate}
      />

      <div className="page-body">
        {tasks.length === 0 && (
          <div className="empty">
            <p className="empty-title">No jobs in the planner</p>
            <p className="section-note">Add the jobs you want reminders for, with how often they are due.</p>
            <button type="button" className="btn btn-primary" onClick={() => setEditing({ task: null })}><span><Plus aria-hidden="true" />Add a job</span></button>
          </div>
        )}

        {overdue.length > 0 && (
          <section aria-labelledby="plan-overdue">
            <div className="section-head">
              <h2 id="plan-overdue" className="section-title">Overdue</h2>
            </div>
            <ul className="rule-list is-urgent">
              {overdue.map(task => (
                <li key={task.id}>
                  <JobRow task={task} onDone={setCompleting} onEdit={edit} />
                </li>
              ))}
            </ul>
          </section>
        )}

        <BikeMap overdue={overdue} upcoming={upcoming} unset={unset} onPick={setCompleting} />

        {upcoming.length > 0 && (
          <section aria-labelledby="plan-next-list">
            <div className="section-head">
              <h2 id="plan-next-list" className="section-title">Coming up</h2>
            </div>
            <ul className="rule-list">
              {upcoming.map(task => (
                <li key={task.id}>
                  <JobRow task={task} compact onDone={setCompleting} onEdit={edit} />
                </li>
              ))}
            </ul>
          </section>
        )}

        {unset.length > 0 && (
          <section aria-labelledby="plan-unset">
            <div className="section-head">
              <h2 id="plan-unset" className="section-title">No baseline yet</h2>
            </div>
            <div className="unset-grid">
              {unset.map(task => (
                <div key={task.id} className="unset-cell">
                  <Decal icon={partIcon(task.task_name)} tone="unset" />
                  <span className="unset-name">{task.task_name}</span>
                  {intervalShort(task) && <Chip icon={Repeat} label="Every">{intervalShort(task)}</Chip>}
                  <div className="unset-actions">
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => setCompleting(task)}>
                      <span><Plus aria-hidden="true" />Set baseline</span>
                    </button>
                    <EditButton task={task} onEdit={edit} />
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>

      <CompleteTaskSheet task={completing} currentOdo={currentOdo} onClose={() => setCompleting(null)} onDone={done} />
      <TaskEditSheet open={Boolean(editing)} task={editing?.task ?? null} onClose={() => setEditing(null)} onDone={done} />
    </>
  );
}

export default MaintenancePlanner;

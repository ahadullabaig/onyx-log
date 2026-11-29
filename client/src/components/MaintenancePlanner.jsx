import React, { useState } from 'react';
import { Pencil } from 'lucide-react';
import PageHero from './PageHero';
import { CompleteTaskSheet, TaskEditSheet } from './TaskSheets';
import { groupTasks, intervalText, lastDoneText } from '../lib/jobs';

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

  const plate = next ? (
    <aside className="plate" aria-labelledby="plan-next">
      <span className="plate-kicker">{overdue.length ? 'Next up, once the overdue jobs are done' : 'Next up'}</span>
      <h2 id="plan-next" className="plate-name">{next.task_name}</h2>
      <p className="plate-text">
        In {next.left.text}{next.left.alt ? ', whichever comes first' : ''}.
      </p>
      <div className="meter" aria-hidden="true">
        <div className="meter-fill" style={{ width: `${next.consumedPercent}%` }} />
      </div>
      <span className="field-hint">{next.consumedPercent}% of the interval used</span>
    </aside>
  ) : null;

  return (
    <>
      <PageHero
        nav={nav}
        title="Planner"
        value={String(overdue.length)}
        side={`${overdue.length === 1 ? 'job' : 'jobs'} overdue\nout of ${tasks.length}`}
        actions={
          <button type="button" className="btn btn-ink btn-sm" onClick={() => setEditing({ task: null })}>
            <span>Add a job</span>
          </button>
        }
        plate={plate}
      />

      <div className="page-body">
        {tasks.length === 0 && (
          <div className="empty">
            <p className="empty-title">No jobs in the planner</p>
            <p className="section-note">Add the jobs you want reminders for, with how often they are due.</p>
            <button type="button" className="btn btn-primary" onClick={() => setEditing({ task: null })}><span>Add a job</span></button>
          </div>
        )}

        {overdue.length > 0 && (
          <section aria-labelledby="plan-overdue">
            <div className="section-head">
              <h2 id="plan-overdue" className="section-title">Overdue</h2>
              <p className="section-note">Most overdue first</p>
            </div>
            <ul className="rule-list is-urgent">
              {overdue.map(task => (
                <li key={task.id}>
                  <div className="job">
                    <div className="job-main">
                      <span className="job-name">{task.task_name}</span>
                      <span className="job-meta">{intervalText(task)}. {lastDoneText(task)}.</span>
                    </div>
                    <div className="job-figure">
                      <span className="job-num accent">{task.late.num}</span>
                      <span className="job-unit">{task.late.unit}</span>
                    </div>
                    <div className="job-actions">
                      <button type="button" className="btn btn-primary" onClick={() => setCompleting(task)}><span>Mark done</span></button>
                      <EditButton task={task} onEdit={edit} />
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}

        {upcoming.length > 0 && (
          <section aria-labelledby="plan-next-list">
            <div className="section-head">
              <h2 id="plan-next-list" className="section-title">Coming up</h2>
              <p className="section-note">Bar shows how much of each interval is used</p>
            </div>
            <ul className="rule-list">
              {upcoming.map(task => (
                <li key={task.id}>
                  <div className="job is-compact">
                    <div className="job-main">
                      <span className="job-name">{task.task_name}</span>
                      <span className="job-meta">
                        {intervalText(task)}. {lastDoneText(task)}.{task.left.alt ? ` Or ${task.left.alt} from now, whichever comes first.` : ''}
                      </span>
                    </div>
                    <div className="job-figure">
                      <span className="job-num">{task.left.num}</span>
                      <span className="job-unit">{task.left.unit}</span>
                      {task.status === 'Due Soon' && <span className="tag tag-orange"><span>Due soon</span></span>}
                    </div>
                    <div className="job-actions">
                      <button type="button" className="btn btn-ghost" onClick={() => setCompleting(task)}><span>Mark done</span></button>
                      <EditButton task={task} onEdit={edit} />
                    </div>
                    <div className="job-meter">
                      <div className="meter" aria-hidden="true">
                        <div className="meter-fill" style={{ width: `${task.consumedPercent}%` }} />
                      </div>
                      <span className="meter-label">{task.consumedPercent}% used</span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}

        {unset.length > 0 && (
          <section aria-labelledby="plan-unset">
            <div className="section-head">
              <h2 id="plan-unset" className="section-title">No baseline yet</h2>
              <p className="section-note">Tell Onyx when each job was last done, and it counts down from there.</p>
            </div>
            <div className="unset-grid">
              {unset.map(task => (
                <div key={task.id} className="unset-cell">
                  <span className="unset-name">{task.task_name}</span>
                  <span className="unset-every">{intervalText(task)}</span>
                  <div className="unset-actions">
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => setCompleting(task)}><span>Set baseline</span></button>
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

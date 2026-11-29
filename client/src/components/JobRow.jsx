import React from 'react';
import { CalendarClock, Check, History, Pencil, Repeat, Route, Timer, Wrench } from 'lucide-react';
import Decal from './Decal';
import RevBar from './RevBar';
import Chip from './Chip';
import { partIcon } from '../lib/icons';
import { intervalShort, lastDoneShort } from '../lib/jobs';

// One planner job, as the Planner and the Dashboard list it: its decal and name,
// the interval and last-done chips, the figure that matters (how late, or how
// long is left), its actions and the rev bar. `task` comes from groupTasks, so
// an overdue one carries `late` and an upcoming one `left`.
function JobRow({ task, compact = false, onDone, onEdit }) {
  const overdue = task.status === 'Overdue';
  const soon = task.status === 'Due Soon';
  const urgent = overdue || soon;
  const figure = overdue ? task.late : task.left;
  const every = intervalShort(task);
  const last = lastDoneShort(task);
  // The other trigger: km when the lead figure is days, days when it is km.
  const AltIcon = figure.unit === 'km' ? CalendarClock : Route;

  return (
    <div className={`job${compact ? ' is-compact' : ''}`}>
      <Decal icon={partIcon(task.task_name)} tone={urgent ? 'urgent' : undefined} />
      <div className="job-main">
        <span className="job-name">{task.task_name}</span>
        <div className="chip-row">
          {every && <Chip icon={Repeat} label="Every">{every}</Chip>}
          {last && <Chip icon={History} label="Last done">{last}</Chip>}
          {task.baselineSource === 'log' && <Chip icon={Wrench}>from the service log</Chip>}
        </div>
      </div>
      <div className="job-figure">
        <div className="job-figure-main">
          <span className={`job-num${urgent ? ' accent' : ''}`}>{figure.num}</span>
          <span className="job-unit">{figure.unit}</span>
          {soon && <span className="tag tag-orange"><span><Timer aria-hidden="true" />Due soon</span></span>}
        </div>
        {!overdue && figure.alt && <Chip icon={AltIcon}>or {figure.alt}</Chip>}
      </div>
      <div className="job-actions">
        <button type="button" className={`btn ${urgent ? 'btn-primary' : 'btn-ghost'}`} onClick={() => onDone(task)}>
          <span><Check aria-hidden="true" />Mark done</span>
        </button>
        {onEdit && (
          <button type="button" className="icon-btn is-boxed" aria-label={`Edit ${task.task_name}`} title="Edit" onClick={() => onEdit(task)}>
            <Pencil aria-hidden="true" />
          </button>
        )}
      </div>
      <RevBar
        percent={task.consumedPercent}
        tone={overdue ? 'over' : soon ? 'soon' : undefined}
        label={overdue ? 'Past the end of its interval' : `${task.consumedPercent}% of its interval used`}
      />
    </div>
  );
}

export default JobRow;

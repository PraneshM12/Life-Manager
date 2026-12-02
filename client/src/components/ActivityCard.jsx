import { IconCheck, IconClock, IconEdit, IconTrash } from './Icons.jsx';
import { fmtTime, toDateStr, toMinutes } from '../utils.js';

// Works out the status label for one task/goal. `now` is "HH:mm".
function statusOf(item, now) {
  if (item.status === 'completed') {
    return item.onTime
      ? { tone: 'good', text: `In time · +${item.pointsAwarded} pts` }
      : { tone: 'late', text: 'Completed late · no reward' };
  }
  const today = toDateStr();
  if (item.date < today || (item.date === today && toMinutes(now) >= toMinutes(item.endTime))) {
    return { tone: 'missed', text: 'Time window passed' };
  }
  if (item.date === today && toMinutes(now) >= toMinutes(item.startTime)) {
    return { tone: 'live', text: 'In progress' };
  }
  return { tone: 'upcoming', text: 'Upcoming' };
}

export default function ActivityCard({ item, now, onToggle, onEdit, onDelete, onProgress }) {
  const isGoal = item.kind === 'goal';
  const done = item.status === 'completed';
  const status = statusOf(item, now);
  const step = item.target >= 20 ? Math.round(item.target / 10) : 1;
  const pct = Math.min(100, Math.round((item.progress / item.target) * 100));

  return (
    <article className={`activity ${done ? 'is-done' : ''} tone-${status.tone}`}>
      <button
        className={`check ${done ? 'checked' : ''}`}
        onClick={() => onToggle(item)}
        aria-label={done ? `Mark "${item.title}" as not done` : `Mark "${item.title}" as done`}
        aria-pressed={done}
      >
        {done ? <IconCheck size={16} strokeWidth={2.5} /> : null}
      </button>

      <div className="activity-main">
        <div className="activity-title-row">
          <h4>{item.title}</h4>
          <span className={`badge badge-${item.priority}`}>{item.priority}</span>
        </div>

        <div className="activity-meta">
          <span className="meta-time"><IconClock size={15} /> {fmtTime(item.startTime)} to {fmtTime(item.endTime)}</span>
          <span className={`status status-${status.tone}`}>{status.text}</span>
        </div>

        {item.notes && <p className="activity-notes">{item.notes}</p>}

        {isGoal && (
          <div className="goal-progress">
            <div className="bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
              <span style={{ width: `${pct}%` }} />
            </div>
            <div className="stepper">
              <button onClick={() => onProgress(item, Math.max(0, item.progress - step))} disabled={item.progress <= 0} aria-label="Decrease progress">−</button>
              <span>
                {item.progress} / {item.target} {item.unit}
              </span>
              <button onClick={() => onProgress(item, item.progress + step)} aria-label="Increase progress">+</button>
            </div>
          </div>
        )}
      </div>

      <div className="activity-actions">
        <button className="icon-btn" onClick={() => onEdit(item)} aria-label="Edit" title="Edit"><IconEdit size={18} /></button>
        <button className="icon-btn danger" onClick={() => onDelete(item)} aria-label="Delete" title="Delete"><IconTrash size={18} /></button>
      </div>
    </article>
  );
}

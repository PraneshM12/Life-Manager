import { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';
import ActivityCard from '../components/ActivityCard.jsx';
import { IconChevronLeft, IconChevronRight } from '../components/Icons.jsx';
import ActivityForm from '../components/ActivityForm.jsx';
import { useToast } from '../context/ToastContext.jsx';
import useCompletion from '../hooks/useCompletion.js';
import { addDays, fmtDateLong, nowTime, toDateStr } from '../utils.js';

// One screen that serves both "Task manager" (kind="task") and "Goal manager" (kind="goal")
export default function ActivityPage({ kind }) {
  const isGoal = kind === 'goal';
  const base = `/${kind}s`;
  const { notify } = useToast();
  const { toggle, setProgress } = useCompletion();

  const [date, setDate] = useState(toDateStr());
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null); // null | 'new' | an item
  const [now, setNow] = useState(nowTime());

  // keep "time window passed" labels fresh
  useEffect(() => {
    const t = setInterval(() => setNow(nowTime()), 30 * 1000);
    return () => clearInterval(t);
  }, []);

  const load = useCallback(async () => {
    try {
      const r = await api.get(`${base}?date=${date}`);
      setItems(r.items);
      setError('');
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [base, date]);

  useEffect(() => {
    setLoading(true);
    load();
  }, [load]);

  // reload when something changes elsewhere (completing from the dashboard, saving the form...)
  useEffect(() => {
    window.addEventListener('lm:activities-changed', load);
    return () => window.removeEventListener('lm:activities-changed', load);
  }, [load]);

  const remove = async (item) => {
    if (!window.confirm(`Delete "${item.title}"?`)) return;
    try {
      await api.del(`${base}/${item.id}`);
      window.dispatchEvent(new Event('lm:activities-changed'));
    } catch (e) {
      notify({ kind: 'error', title: 'Could not delete', message: e.message });
    }
  };

  const done = items.filter((i) => i.status === 'completed');
  const earned = done.reduce((sum, i) => sum + (i.pointsAwarded || 0), 0);
  const pct = items.length ? Math.round((done.length / items.length) * 100) : 0;
  const isToday = date === toDateStr();

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>{isGoal ? 'Goal manager' : 'Task manager'}</h1>
          <p className="muted">
            {isGoal
              ? 'Fix your target for the day, set the time window, and earn 25 points for hitting it in time.'
              : 'List what you will do today with a start and end time. Finish inside the window to earn 10 points.'}
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => setEditing('new')}>
          + {isGoal ? 'Set a goal' : 'Add task'}
        </button>
      </div>

      <div className="date-nav card">
        <button className="icon-btn" onClick={() => setDate(addDays(date, -1))} aria-label="Previous day"><IconChevronLeft size={18} /></button>
        <div className="date-nav-center">
          <strong>{isToday ? 'Today' : fmtDateLong(date)}</strong>
          {isToday && <small className="muted">{fmtDateLong(date)}</small>}
        </div>
        <button className="icon-btn" onClick={() => setDate(addDays(date, 1))} aria-label="Next day"><IconChevronRight size={18} /></button>
        <input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} aria-label="Pick a date" />
        {!isToday && <button className="btn btn-ghost btn-sm" onClick={() => setDate(toDateStr())}>Today</button>}
      </div>

      {items.length > 0 && (
        <div className="summary-strip card">
          <div>
            <strong>{done.length}</strong> of <strong>{items.length}</strong> done
          </div>
          <div className="bar grow"><span style={{ width: `${pct}%` }} /></div>
          <div className="points-earned">{earned} pts earned</div>
        </div>
      )}

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div className="center-block"><div className="spinner" /></div>
      ) : items.length === 0 ? (
        <div className="empty card">
          <img className="empty-art" src={isGoal ? '/images/target-lines.svg' : '/images/planner-lines.svg'} alt="" width="200" height="150" />
          <h3>{isGoal ? 'No goals for this day' : 'Nothing planned for this day'}</h3>
          <p className="muted">
            {isGoal ? 'Pick one target you want to hit and give it a time window.' : 'Add your first task and choose when it starts and ends.'}
          </p>
          <button className="btn btn-primary" onClick={() => setEditing('new')}>
            + {isGoal ? 'Set a goal' : 'Add task'}
          </button>
        </div>
      ) : (
        <div className="activity-list">
          {items.map((item) => (
            <ActivityCard
              key={item.id}
              item={item}
              now={now}
              onToggle={toggle}
              onEdit={setEditing}
              onDelete={remove}
              onProgress={setProgress}
            />
          ))}
        </div>
      )}

      {editing && (
        <ActivityForm
          kind={kind}
          initial={editing === 'new' ? null : editing}
          defaultDate={date}
          onClose={() => setEditing(null)}
          onSaved={() => setEditing(null)}
        />
      )}
    </div>
  );
}

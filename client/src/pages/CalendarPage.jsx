import { IconChevronLeft, IconChevronRight } from '../components/Icons.jsx';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../api.js';
import ActivityCard from '../components/ActivityCard.jsx';
import ActivityForm from '../components/ActivityForm.jsx';
import { useToast } from '../context/ToastContext.jsx';
import useCompletion from '../hooks/useCompletion.js';
import { fmtDateLong, money, nowTime, pad, toDateStr } from '../utils.js';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function CalendarPage() {
  const { notify } = useToast();
  const { toggle, setProgress } = useCompletion();

  const [cursor, setCursor] = useState(() => {
    const d = new Date();
    return { y: d.getFullYear(), m: d.getMonth() }; // m is 0-11
  });
  const [selected, setSelected] = useState(toDateStr());
  const [data, setData] = useState({ activities: [], expenseTotals: {} });
  const [error, setError] = useState('');
  const [form, setForm] = useState(null); // { kind, initial }
  const [now, setNow] = useState(nowTime());

  useEffect(() => {
    const t = setInterval(() => setNow(nowTime()), 30 * 1000);
    return () => clearInterval(t);
  }, []);

  const month = `${cursor.y}-${pad(cursor.m + 1)}`;

  const load = useCallback(async () => {
    try {
      setData(await api.get(`/calendar?month=${month}`));
      setError('');
    } catch (e) {
      setError(e.message);
    }
  }, [month]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    window.addEventListener('lm:activities-changed', load);
    return () => window.removeEventListener('lm:activities-changed', load);
  }, [load]);

  const byDate = useMemo(() => {
    const map = {};
    data.activities.forEach((a) => {
      (map[a.date] ||= []).push(a);
    });
    return map;
  }, [data.activities]);

  // grid cells: leading blanks, then every day of the month, then trailing blanks
  const cells = useMemo(() => {
    const lead = new Date(cursor.y, cursor.m, 1).getDay();
    const total = new Date(cursor.y, cursor.m + 1, 0).getDate();
    const list = Array(lead).fill(null);
    for (let d = 1; d <= total; d += 1) list.push(toDateStr(new Date(cursor.y, cursor.m, d)));
    while (list.length % 7 !== 0) list.push(null);
    return list;
  }, [cursor]);

  const shiftMonth = (delta) =>
    setCursor(({ y, m }) => {
      const d = new Date(y, m + delta, 1);
      return { y: d.getFullYear(), m: d.getMonth() };
    });

  const goToday = () => {
    const d = new Date();
    setCursor({ y: d.getFullYear(), m: d.getMonth() });
    setSelected(toDateStr());
  };

  const remove = async (item) => {
    if (!window.confirm(`Delete "${item.title}"?`)) return;
    try {
      await api.del(`/${item.kind}s/${item.id}`);
      window.dispatchEvent(new Event('lm:activities-changed'));
    } catch (e) {
      notify({ kind: 'error', title: 'Could not delete', message: e.message });
    }
  };

  const today = toDateStr();
  const dayItems = byDate[selected] || [];
  const daySpend = data.expenseTotals[selected] || 0;
  const monthLabel = new Date(cursor.y, cursor.m, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Calendar</h1>
          <p className="muted">Everything scheduled, and what you spent, in one view. Tap a day to plan it.</p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="two-col calendar-layout">
        <section className="card">
          <div className="cal-head">
            <button className="icon-btn" onClick={() => shiftMonth(-1)} aria-label="Previous month"><IconChevronLeft size={18} /></button>
            <h3>{monthLabel}</h3>
            <button className="icon-btn" onClick={() => shiftMonth(1)} aria-label="Next month"><IconChevronRight size={18} /></button>
            <button className="btn btn-ghost btn-sm" onClick={goToday}>Today</button>
          </div>

          <p className="cal-legend">
            <span><i className="swatch swatch-task" />Tasks done / total</span>
            <span><i className="swatch swatch-goal" />Goals done / total</span>
            <span><i className="swatch swatch-spend" />Spent</span>
          </p>

          <div className="cal-grid cal-weekdays" aria-hidden="true">
            {WEEKDAYS.map((w) => <div key={w}>{w}</div>)}
          </div>

          <div className="cal-grid">
            {cells.map((date, idx) => {
              if (!date) return <div key={`blank-${idx}`} className="cal-cell blank" />;
              const items = byDate[date] || [];
              const tasks = items.filter((i) => i.kind === 'task');
              const goals = items.filter((i) => i.kind === 'goal');
              const spend = data.expenseTotals[date] || 0;
              const classes = ['cal-cell', date === today ? 'is-today' : '', date === selected ? 'is-selected' : ''].join(' ');
              return (
                <button key={date} className={classes} onClick={() => setSelected(date)} aria-label={fmtDateLong(date)} aria-pressed={date === selected}>
                  <span className="cal-day">{Number(date.slice(8))}</span>
                  <span className="cal-chips">
                    {tasks.length > 0 && <span className="cal-chip chip-task" title="Tasks done / total">{tasks.filter((t) => t.status === 'completed').length}/{tasks.length}</span>}
                    {goals.length > 0 && <span className="cal-chip chip-goal" title="Goals done / total">{goals.filter((g) => g.status === 'completed').length}/{goals.length}</span>}
                    {spend > 0 && <span className="cal-chip chip-spend">{money(spend)}</span>}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="card day-panel">
          <div className="card-head">
            <div>
              <h3>{selected === today ? 'Today' : fmtDateLong(selected)}</h3>
              {selected === today && <small className="muted">{fmtDateLong(selected)}</small>}
            </div>
          </div>

          <div className="row-gap">
            <button className="btn btn-primary btn-sm" onClick={() => setForm({ kind: 'task', initial: null })}>+ Task</button>
            <button className="btn btn-ghost btn-sm" onClick={() => setForm({ kind: 'goal', initial: null })}>+ Goal</button>
          </div>

          <div className="day-spend">Spent: <strong>{money(daySpend)}</strong></div>

          {dayItems.length === 0 ? (
            <div className="empty-small">
              <img className="empty-art" src="/images/calendar-grid.svg" alt="" width="200" height="148" />
              <p className="muted">Nothing scheduled for this day.</p>
            </div>
          ) : (
            <div className="activity-list compact">
              {dayItems.map((item) => (
                <ActivityCard
                  key={item.id}
                  item={item}
                  now={now}
                  onToggle={toggle}
                  onEdit={(it) => setForm({ kind: it.kind, initial: it })}
                  onDelete={remove}
                  onProgress={setProgress}
                />
              ))}
            </div>
          )}
        </section>
      </div>

      {form && (
        <ActivityForm
          kind={form.kind}
          initial={form.initial}
          defaultDate={selected}
          onClose={() => setForm(null)}
          onSaved={() => setForm(null)}
        />
      )}
    </div>
  );
}

import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import useCompletion from '../hooks/useCompletion.js';
import { fmtDateLong, fmtDateShort, fmtTime, greeting, money, nowTime, toDateStr, weekdayShort } from '../utils.js';

const pctOf = (done, total) => (total ? Math.round((done / total) * 100) : 0);

export default function Dashboard() {
  const { user } = useAuth();
  const { toggle } = useCompletion();
  const [data, setData] = useState(null);
  const [week, setWeek] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const [d, w] = await Promise.all([
        api.get(`/dashboard?date=${toDateStr()}&time=${nowTime()}`),
        api.get('/expenses/summary/trends?range=week'),
      ]);
      setData(d);
      setWeek(w);
      setError('');
    } catch (e) {
      setError(e.message);
    }
  }, []);

  useEffect(() => {
    load();
    window.addEventListener('lm:activities-changed', load);
    return () => window.removeEventListener('lm:activities-changed', load);
  }, [load]);

  if (error) return <div className="alert alert-error">{error}</div>;
  if (!data || !week) return <div className="center-block"><div className="spinner" /></div>;

  const { tasks, goals, expenses, upNext } = data;
  const diff = expenses.today - expenses.yesterday;
  const chartData = week.series.map((d) => ({ day: weekdayShort(d.date), total: d.total, full: fmtDateShort(d.date) }));

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>{greeting()}, {user.name.split(' ')[0]}</h1>
          <p className="muted">{fmtDateLong(data.date)}</p>
        </div>
      </div>

      <div className="stat-grid">
        <Link to="/tasks" className="card stat">
          <div className="stat-label">Tasks today</div>
          <div className="stat-value">{tasks.done}<span>/{tasks.total}</span></div>
          <div className="bar"><span style={{ width: `${pctOf(tasks.done, tasks.total)}%` }} /></div>
          <small className="muted">{tasks.total === 0 ? 'Nothing planned yet' : `${tasks.onTime} finished in time`}</small>
        </Link>

        <Link to="/goals" className="card stat">
          <div className="stat-label">Goals today</div>
          <div className="stat-value">{goals.done}<span>/{goals.total}</span></div>
          <div className="bar"><span style={{ width: `${pctOf(goals.done, goals.total)}%` }} /></div>
          <small className="muted">{goals.total === 0 ? 'No target set yet' : `${goals.onTime} hit in time`}</small>
        </Link>

        <Link to="/expenses" className="card stat">
          <div className="stat-label">Spent today</div>
          <div className="stat-value">{money(expenses.today)}</div>
          <small className={diff > 0 ? 'text-warn' : 'text-good'}>
            {expenses.yesterday === 0 && expenses.today === 0
              ? 'No spending logged'
              : diff === 0
              ? 'Same as yesterday'
              : `${money(Math.abs(diff))} ${diff > 0 ? 'more' : 'less'} than yesterday`}
          </small>
        </Link>

        <div className="card stat">
          <div className="stat-label">Level {user.level} · {user.rank}</div>
          <div className="stat-value">{user.points}<span> pts</span></div>
          <div className="bar bar-gold"><span style={{ width: `${(user.levelProgress / user.pointsPerLevel) * 100}%` }} /></div>
          <small className="muted">{user.pointsPerLevel - user.levelProgress} pts to level {user.level + 1} · {user.streak} day streak</small>
        </div>
      </div>

      <div className="two-col">
        <section className="card">
          <div className="card-head">
            <h3>Up next</h3>
            <small className="muted">Tick it off before the end time to earn points</small>
          </div>
          {upNext.length === 0 ? (
            <div className="empty-small">
              <p className="muted">
                {tasks.total + goals.total === 0
                  ? 'Your day is empty. Plan it in Tasks or Goals.'
                  : 'Everything planned for today is done.'}
              </p>
              <div className="row-gap">
                <Link className="btn btn-ghost btn-sm" to="/tasks">Add a task</Link>
                <Link className="btn btn-ghost btn-sm" to="/goals">Set a goal</Link>
              </div>
            </div>
          ) : (
            <ul className="mini-list">
              {upNext.map((it) => (
                <li key={it.id}>
                  <button className="check" onClick={() => toggle(it)} aria-label={`Mark "${it.title}" as done`} />
                  <div className="grow">
                    <strong>{it.title}</strong>
                    <small className="muted">{fmtTime(it.startTime)} to {fmtTime(it.endTime)}</small>
                  </div>
                  <span className={`tag tag-${it.kind}`}>{it.kind === 'goal' ? 'Goal' : 'Task'}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card">
          <div className="card-head">
            <h3>Spending this week</h3>
            <small className="muted">{money(week.total)} total · {money(week.average)}/day</small>
          </div>
          <div className="chart-box">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(244,241,234,0.1)" vertical={false} />
                <XAxis dataKey="day" tick={{ fill: 'currentColor', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: 'currentColor', fontSize: 12 }} axisLine={false} tickLine={false} width={48} />
                <Tooltip
                  cursor={{ fill: 'rgba(244,241,234,0.06)' }}
                  formatter={(v) => [money(v), 'Spent']}
                  labelFormatter={(label, payload) => payload?.[0]?.payload?.full || label}
                />
                <Bar dataKey="total" fill="#A31C1B" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>
    </div>
  );
}

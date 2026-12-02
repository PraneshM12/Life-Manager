import { useCallback, useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api } from '../api.js';
import { IconChevronLeft, IconChevronRight, IconTrash } from '../components/Icons.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { CATEGORIES, addDays, categoryMeta, fmtDateLong, fmtDateShort, money, toDateStr, weekdayShort } from '../utils.js';

function Insights({ items }) {
  return (
    <ul className="insight-list">
      {items.map((i, idx) => (
        <li key={idx} className={`insight insight-${i.type}`}>
          <span>{i.text}</span>
        </li>
      ))}
    </ul>
  );
}

function CategoryBars({ rows }) {
  if (!rows.length) return null;
  return (
    <ul className="cat-bars">
      {rows.map((r) => {
        const meta = categoryMeta(r.category);
        return (
          <li key={r.category}>
            <div className="cat-row">
              <span className="cat-label"><i className="swatch" style={{ background: meta.color }} />{r.category}</span>
              <span><strong>{money(r.total)}</strong> <small className="muted">{r.pct}%</small></span>
            </div>
            <div className="bar"><span style={{ width: `${r.pct}%`, background: meta.color }} /></div>
          </li>
        );
      })}
    </ul>
  );
}

export default function Expenses() {
  const { notify } = useToast();
  const [date, setDate] = useState(toDateStr());
  const [list, setList] = useState({ items: [], total: 0 });
  const [day, setDay] = useState(null);
  const [range, setRange] = useState('week');
  const [trends, setTrends] = useState(null);
  const [error, setError] = useState('');

  const [form, setForm] = useState({ amount: '', category: 'Food', note: '' });
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  const loadDay = useCallback(async () => {
    try {
      const [l, d] = await Promise.all([api.get(`/expenses?date=${date}`), api.get(`/expenses/summary/day?date=${date}`)]);
      setList(l);
      setDay(d);
      setError('');
    } catch (e) {
      setError(e.message);
    }
  }, [date]);

  const loadTrends = useCallback(async () => {
    try {
      setTrends(await api.get(`/expenses/summary/trends?range=${range}`));
    } catch (e) {
      setError(e.message);
    }
  }, [range]);

  useEffect(() => {
    loadDay();
  }, [loadDay]);

  useEffect(() => {
    loadTrends();
  }, [loadTrends]);

  const add = async (e) => {
    e.preventDefault();
    setFormError('');
    const amount = Number(form.amount);
    if (!(amount > 0)) return setFormError('Enter an amount greater than 0');
    setBusy(true);
    try {
      await api.post('/expenses', { amount, category: form.category, note: form.note, date });
      setForm((f) => ({ ...f, amount: '', note: '' }));
      await Promise.all([loadDay(), loadTrends()]);
      notify({ kind: 'success', title: 'Expense added', message: `${money(amount)} on ${form.category}`, duration: 2500 });
    } catch (err) {
      setFormError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const remove = async (item) => {
    if (!window.confirm(`Delete ${money(item.amount)} (${item.category})?`)) return;
    try {
      await api.del(`/expenses/${item.id}`);
      await Promise.all([loadDay(), loadTrends()]);
    } catch (e) {
      notify({ kind: 'error', title: 'Could not delete', message: e.message });
    }
  };

  const isToday = date === toDateStr();
  const budgetPct = day && day.budget > 0 ? Math.min(100, Math.round((day.total / day.budget) * 100)) : 0;
  const chartData = trends
    ? trends.series.map((d) => ({
        label: trends.days === 7 ? weekdayShort(d.date) : d.date.slice(8),
        total: d.total,
        full: fmtDateShort(d.date),
      }))
    : [];

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Expense manager</h1>
          <p className="muted">Log what you spend any time of day. Your insights update instantly.</p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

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

      <div className="two-col">
        {/* ---------- add + list ---------- */}
        <div className="stack">
          <section className="card">
            <div className="card-head">
              <h3>Add expense</h3>
              <small className="muted">for {isToday ? 'today' : fmtDateShort(date)}</small>
            </div>
            {formError && <div className="alert alert-error" role="alert">{formError}</div>}
            <form onSubmit={add} className="form" noValidate>
              <label className="field">
                <span>Amount (₹)</span>
                <input
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="any"
                  placeholder="0"
                  className="amount-input"
                  value={form.amount}
                  onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
                />
              </label>

              <div className="field">
                <span>Category</span>
                <div className="cat-grid">
                  {CATEGORIES.map((c) => (
                    <button
                      type="button"
                      key={c.name}
                      className={`cat-btn ${form.category === c.name ? 'selected' : ''}`}
                      style={form.category === c.name ? { borderColor: c.color, background: `${c.color}1f` } : undefined}
                      onClick={() => setForm((f) => ({ ...f, category: c.name }))}
                      aria-pressed={form.category === c.name}
                    >
                      <i className="swatch" style={{ background: c.color }} />
                      <span>{c.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              <label className="field">
                <span>Note (optional)</span>
                <input type="text" maxLength={200} placeholder="e.g. lunch with friends" value={form.note} onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))} />
              </label>

              <button className="btn btn-primary btn-block" disabled={busy}>
                {busy ? 'Adding…' : 'Add expense'}
              </button>
            </form>
          </section>

          <section className="card">
            <div className="card-head">
              <h3>{isToday ? "Today's entries" : 'Entries'}</h3>
              <strong>{money(list.total)}</strong>
            </div>
            {list.items.length === 0 ? (
              <div className="empty-small">
                <img className="empty-art" src="/images/spending-bars.svg" alt="" width="200" height="145" />
                <p className="muted">Nothing logged for this day yet.</p>
              </div>
            ) : (
              <ul className="expense-list">
                {list.items.map((x) => {
                  const meta = categoryMeta(x.category);
                  return (
                    <li key={x.id}>
                      <i className="swatch swatch-lg" style={{ background: meta.color }} />
                      <div className="grow">
                        <strong>{x.category}</strong>
                        <small className="muted">
                          {x.note || 'No note'} · {new Date(x.createdAt).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}
                        </small>
                      </div>
                      <strong>{money(x.amount)}</strong>
                      <button className="icon-btn danger" onClick={() => remove(x)} aria-label="Delete expense"><IconTrash size={18} /></button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        {/* ---------- day insights ---------- */}
        <div className="stack">
          <section className="card insights-card">
            <div className="card-head">
              <h3>{isToday ? "Today's insights" : `Insights · ${fmtDateShort(date)}`}</h3>
            </div>
            {!day ? (
              <div className="center-block"><div className="spinner" /></div>
            ) : (
              <>
                <div className="big-number">{money(day.total)}</div>
                <small className="muted">
                  {day.count} {day.count === 1 ? 'entry' : 'entries'} · yesterday {money(day.yesterday)} · 7-day avg {money(day.avg7)}
                </small>

                {day.budget > 0 && (
                  <div className="budget">
                    <div className="cat-row">
                      <span>Daily budget</span>
                      <span>{money(day.total)} / {money(day.budget)}</span>
                    </div>
                    <div className={`bar ${day.total > day.budget ? 'bar-over' : ''}`}><span style={{ width: `${budgetPct}%` }} /></div>
                  </div>
                )}

                <Insights items={day.insights} />
                <CategoryBars rows={day.byCategory} />
              </>
            )}
          </section>
        </div>
      </div>

      {/* ---------- trends ---------- */}
      <section className="card">
        <div className="card-head">
          <h3>Spending trends</h3>
          <div className="tabs" role="tablist">
            <button role="tab" aria-selected={range === 'week'} className={range === 'week' ? 'active' : ''} onClick={() => setRange('week')}>Last 7 days</button>
            <button role="tab" aria-selected={range === 'month'} className={range === 'month' ? 'active' : ''} onClick={() => setRange('month')}>Last 30 days</button>
          </div>
        </div>

        {!trends ? (
          <div className="center-block"><div className="spinner" /></div>
        ) : (
          <>
            <div className="trend-stats">
              <div><small className="muted">Total</small><strong>{money(trends.total)}</strong></div>
              <div><small className="muted">Daily average</small><strong>{money(trends.average)}</strong></div>
              <div>
                <small className="muted">Highest day</small>
                <strong>{trends.highest ? `${money(trends.highest.total)} · ${fmtDateShort(trends.highest.date)}` : 'n/a'}</strong>
              </div>
              <div>
                <small className="muted">vs previous {trends.range}</small>
                <strong className={trends.changePct > 0 ? 'text-warn' : trends.changePct < 0 ? 'text-good' : ''}>
                  {trends.changePct === null ? 'n/a' : `${trends.changePct > 0 ? '+' : ''}${trends.changePct}%`}
                </strong>
              </div>
            </div>

            <div className="chart-box chart-tall">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(128,128,128,0.2)" vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: 'currentColor', fontSize: 12 }} axisLine={false} tickLine={false} interval={trends.days === 7 ? 0 : 2} />
                  <YAxis tick={{ fill: 'currentColor', fontSize: 12 }} axisLine={false} tickLine={false} width={52} />
                  <Tooltip
                    cursor={{ fill: 'rgba(99,102,241,0.08)' }}
                    formatter={(v) => [money(v), 'Spent']}
                    labelFormatter={(label, payload) => payload?.[0]?.payload?.full || label}
                  />
                  <Bar dataKey="total" fill="#6366f1" radius={[5, 5, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="two-col trend-bottom">
              <div>
                <h4>Where it went</h4>
                {trends.byCategory.length ? <CategoryBars rows={trends.byCategory} /> : <p className="muted">No spending in this period.</p>}
              </div>
              <div>
                <h4>What stands out</h4>
                <Insights items={trends.insights} />
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  );
}

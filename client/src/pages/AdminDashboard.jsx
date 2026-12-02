import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api } from '../api.js';
import BrandMark from '../components/BrandMark.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { fmtDateShort } from '../utils.js';

const fmtDateTime = (iso) =>
  iso
    ? new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' })
    : 'Never';

export default function AdminDashboard() {
  const { user, logout } = useAuth();
  const [stats, setStats] = useState(null);
  const [list, setList] = useState(null);
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');

  // wait a moment after typing before searching
  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(query.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [query]);

  const loadStats = useCallback(async () => {
    try {
      setStats(await api.get('/admin/stats'));
      setError('');
    } catch (e) {
      setError(e.message);
    }
  }, []);

  const loadUsers = useCallback(async () => {
    try {
      setList(await api.get(`/admin/users?page=${page}&limit=15&q=${encodeURIComponent(search)}`));
      setError('');
    } catch (e) {
      setError(e.message);
    }
  }, [page, search]);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const refresh = () => {
    loadStats();
    loadUsers();
  };

  const cards = stats && [
    { label: 'Total users', value: stats.totalUsers },
    { label: 'Joined in the last 24 hours', value: stats.newLast24h },
    { label: 'Joined in the last 7 days', value: stats.newLast7d },
    { label: 'Joined in the last 30 days', value: stats.newLast30d },
    { label: 'Logged in during the last 7 days', value: stats.activeLast7d },
    { label: 'Text messages turned on', value: stats.smsEnabled },
  ];
  const chartData = stats ? stats.signupsByDay.map((d) => ({ day: fmtDateShort(d.date), count: d.count })) : [];

  return (
    <div className="admin-shell">
      <header className="admin-head">
        <div className="brand">
          <BrandMark /> <span>Life Manager</span> <span className="admin-tag">Admin</span>
        </div>
        <div className="row-gap">
          <small className="muted">{user.name}</small>
          <button className="btn btn-ghost btn-sm" onClick={refresh}>Refresh</button>
          <button className="btn btn-ghost btn-sm" onClick={logout}>Log out</button>
        </div>
      </header>

      <main className="admin-main">
        <div className="page-head">
          <div>
            <h1>Users</h1>
            <p className="muted">How many people use the app. Phone numbers are masked and only the admin can open this page.</p>
          </div>
        </div>

        {error && <div className="alert alert-error" role="alert">{error}</div>}

        {!stats ? (
          <div className="center-block"><div className="spinner" /></div>
        ) : (
          <>
            <div className="admin-stats">
              {cards.map((c) => (
                <div key={c.label} className="card stat">
                  <div className="stat-label">{c.label}</div>
                  <div className="stat-value">{c.value}</div>
                </div>
              ))}
            </div>

            <section className="card">
              <div className="card-head">
                <h3>New users per day</h3>
                <small className="muted">Last 14 days, {stats.timezone}</small>
              </div>
              <div className="chart-box">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                    <CartesianGrid stroke="rgba(244,241,234,0.1)" strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="day" tick={{ fill: 'currentColor', fontSize: 11 }} axisLine={false} tickLine={false} interval="preserveStartEnd" />
                    <YAxis allowDecimals={false} tick={{ fill: 'currentColor', fontSize: 12 }} axisLine={false} tickLine={false} width={44} />
                    <Tooltip cursor={{ fill: 'rgba(244,241,234,0.06)' }} formatter={(v) => [v, 'New users']} />
                    <Bar dataKey="count" fill="#A31C1B" radius={[2, 2, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          </>
        )}

        <section className="card">
          <div className="card-head">
            <h3>All users{list ? ` (${list.total})` : ''}</h3>
            <input
              type="search"
              className="admin-search"
              placeholder="Search by name or phone"
              aria-label="Search users"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          {!list ? (
            <div className="center-block"><div className="spinner" /></div>
          ) : list.users.length === 0 ? (
            <p className="muted">{search ? 'No users match that search.' : 'No users have signed up yet.'}</p>
          ) : (
            <>
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Age</th>
                      <th>Phone</th>
                      <th>Level</th>
                      <th>Points</th>
                      <th>Streak</th>
                      <th>SMS</th>
                      <th>Joined</th>
                      <th>Last login</th>
                    </tr>
                  </thead>
                  <tbody>
                    {list.users.map((u) => (
                      <tr key={u.id}>
                        <td data-label="Name"><strong>{u.name}</strong></td>
                        <td data-label="Age">{u.age}</td>
                        <td data-label="Phone"><code>{u.phone}</code></td>
                        <td data-label="Level">{u.level} · {u.rank}</td>
                        <td data-label="Points">{u.points}</td>
                        <td data-label="Streak">{u.streak}</td>
                        <td data-label="SMS">{u.smsEnabled ? 'On' : 'Off'}</td>
                        <td data-label="Joined">{fmtDateTime(u.joinedAt)}</td>
                        <td data-label="Last login">{fmtDateTime(u.lastLoginAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="pager">
                <button className="btn btn-ghost btn-sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</button>
                <span className="muted">Page {list.page} of {list.pages}</span>
                <button className="btn btn-ghost btn-sm" disabled={page >= list.pages} onClick={() => setPage((p) => p + 1)}>Next</button>
              </div>
            </>
          )}
        </section>
      </main>

      <footer className="site-footer">
        <Link to="/privacy">Privacy policy</Link>
        <Link to="/terms">Terms and conditions</Link>
      </footer>
    </div>
  );
}

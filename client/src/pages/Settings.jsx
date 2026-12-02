import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

const notificationState = () => (typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported');

export default function Settings() {
  const { user, setUser, logout } = useAuth();
  const { notify } = useToast();
  const [form, setForm] = useState({
    name: user.name,
    age: user.age,
    dailyBudget: user.dailyBudget || '',
    dayEndTime: user.dayEndTime || '21:00',
    smsEnabled: Boolean(user.smsEnabled),
    morningTime: user.morningTime || '07:00',
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [testing, setTesting] = useState('');
  const [testResult, setTestResult] = useState(null);
  const [permission, setPermission] = useState(notificationState);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const save = async (e) => {
    e.preventDefault();
    setError('');
    const age = Number(form.age);
    if (form.name.trim().length < 2) return setError('Please enter your name');
    if (!Number.isInteger(age) || age < 5 || age > 120) return setError('Please enter a valid age');
    setBusy(true);
    try {
      const r = await api.put('/auth/me', {
        name: form.name.trim(),
        age,
        dailyBudget: Number(form.dailyBudget) || 0,
        dayEndTime: form.dayEndTime,
        smsEnabled: form.smsEnabled,
        morningTime: form.morningTime,
      });
      setUser(r.user);
      notify({ kind: 'success', title: 'Settings saved', duration: 2500 });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  // Sends today's real morning/evening message right now, using the saved settings
  const sendTest = async (kind) => {
    setError('');
    setTestResult(null);
    setTesting(kind);
    try {
      setTestResult(await api.post('/notify/test', { kind }));
    } catch (err) {
      setError(err.message);
    } finally {
      setTesting('');
    }
  };

  const askPermission = async () => {
    try {
      setPermission(await Notification.requestPermission());
    } catch {
      /* ignore */
    }
  };

  const testNotification = () => {
    notify({ kind: 'reminder', title: 'Test reminder', message: 'This is how your reminders will look.', duration: 5000 });
    try {
      if (Notification.permission === 'granted') new Notification('Test reminder', { body: 'This is how your reminders will look.' });
    } catch {
      /* ignore */
    }
  };

  return (
    <div className="page narrow">
      <div className="page-head">
        <div>
          <h1>Settings</h1>
          <p className="muted">Your profile, budget and reminders.</p>
        </div>
      </div>

      <section className="card">
        <h3>Profile &amp; spending</h3>
        {error && <div className="alert alert-error" role="alert">{error}</div>}
        <form className="form" onSubmit={save} noValidate>
          <div className="grid-2">
            <label className="field">
              <span>Name</span>
              <input type="text" value={form.name} onChange={set('name')} />
            </label>
            <label className="field">
              <span>Age</span>
              <input type="number" min="5" max="120" value={form.age} onChange={set('age')} />
            </label>
          </div>

          <label className="field">
            <span>Phone number</span>
            <input type="text" value={user.phone} disabled />
            <small className="muted">Used to log in and to receive password reset codes.</small>
          </label>

          <label className="field">
            <span>Daily spending budget (₹)</span>
            <input type="number" min="0" step="any" placeholder="0 = no budget" value={form.dailyBudget} onChange={set('dailyBudget')} />
          </label>

          <fieldset className="sms-box">
            <legend>Messages to your phone (SMS)</legend>

            <label className="check-row">
              <input
                type="checkbox"
                checked={form.smsEnabled}
                onChange={(e) => setForm((f) => ({ ...f, smsEnabled: e.target.checked }))}
              />
              <span>Send me an SMS every morning and every evening</span>
            </label>

            <div className="grid-2">
              <label className="field">
                <span>Morning message at</span>
                <input type="time" value={form.morningTime} onChange={set('morningTime')} />
              </label>
              <label className="field">
                <span>Evening summary at</span>
                <input type="time" value={form.dayEndTime} onChange={set('dayEndTime')} />
              </label>
            </div>

            <p className="hint">
              Morning: a good-morning note asking you to add your goals. Evening: your streak, level and today's total
              spending. Messages go to {user.phone}. The evening time also controls the in-app spending reminder.
            </p>

            <div className="row-gap">
              <button type="button" className="btn btn-ghost btn-sm" disabled={Boolean(testing)} onClick={() => sendTest('morning')}>
                {testing === 'morning' ? 'Sending…' : 'Send test morning SMS'}
              </button>
              <button type="button" className="btn btn-ghost btn-sm" disabled={Boolean(testing)} onClick={() => sendTest('evening')}>
                {testing === 'evening' ? 'Sending…' : 'Send test evening SMS'}
              </button>
            </div>
            <small className="muted">Save your changes first. A test uses your saved phone number.</small>

            {testResult && (
              <div className={`alert ${testResult.delivered ? 'alert-success' : 'alert-dev'}`}>
                {testResult.delivered
                  ? `Sent to ${testResult.to}:`
                  : 'Development mode: no real SMS was sent. This is what it would say:'}
                <div className="sms-preview">{testResult.message}</div>
              </div>
            )}
          </fieldset>

          <div>
            <button className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button>
          </div>
        </form>
      </section>

      <section className="card">
        <h3>Notifications</h3>
        <p className="muted">
          Reminders appear inside the app. Allow browser notifications to also get pop-ups while this tab is in the background. The app tab needs to stay open in your browser.
        </p>
        <div className="row-gap">
          {permission === 'default' && <button className="btn btn-primary" onClick={askPermission}>Enable notifications</button>}
          {permission === 'granted' && <span className="badge badge-good">Browser notifications are on</span>}
          {permission === 'denied' && <span className="badge badge-high">Blocked in your browser settings</span>}
          {permission === 'unsupported' && <span className="badge">Not supported in this browser</span>}
          <button className="btn btn-ghost" onClick={testNotification}>Send a test</button>
        </div>
      </section>

      <section className="card">
        <h3>Your rewards</h3>
        <div className="trend-stats">
          <div><small className="muted">Level</small><strong>{user.level} · {user.rank}</strong></div>
          <div><small className="muted">Points</small><strong>{user.points}</strong></div>
          <div><small className="muted">Finished in time</small><strong>{user.onTimeCount}</strong></div>
          <div><small className="muted">Current streak</small><strong>{user.streak} days</strong></div>
        </div>
        <ul className="rules">
          <li>Task finished before its end time: <strong>+10 points</strong></li>
          <li>Goal target reached before its end time: <strong>+25 points</strong></li>
          <li>First reward of the day while on a 3+ day streak: <strong>+5 bonus</strong></li>
          <li>Finished after the end time: completed, but no points</li>
          <li>Every 100 points is a new level</li>
        </ul>
      </section>

      <section className="card">
        <h3>Login session</h3>
        <p className="muted">See when your current login (JWT) expires, or log out of every device at once.</p>
        <div>
          <Link className="btn btn-ghost" to="/session">View session details</Link>
        </div>
      </section>

      <button className="btn btn-ghost" onClick={logout}>Log out</button>
    </div>
  );
}

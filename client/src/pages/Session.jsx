import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, setToken } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

const fmt = (iso) =>
  new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', second: '2-digit' });

function timeLeft(seconds) {
  if (seconds <= 0) return 'Expired';
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (d > 0) return `${d} day${d === 1 ? '' : 's'} ${h} hour${h === 1 ? '' : 's'}`;
  if (h > 0) return `${h} hour${h === 1 ? '' : 's'} ${m} minute${m === 1 ? '' : 's'}`;
  return `${m} minute${m === 1 ? '' : 's'}`;
}

export default function Session() {
  const { user, setUser } = useAuth();
  const { notify } = useToast();
  const [info, setInfo] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(Date.now());
  const [loadedAt, setLoadedAt] = useState(Date.now());

  const load = useCallback(async () => {
    try {
      setInfo(await api.get('/session/info'));
      setLoadedAt(Date.now());
      setError('');
    } catch (e) {
      setError(e.message);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // refresh the "time left" text every 15 seconds
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(t);
  }, []);

  const logoutAll = async () => {
    if (!window.confirm('Log out of every device, including old logins on other phones and browsers? This device stays logged in.')) return;
    setBusy(true);
    try {
      const r = await api.post('/session/logout-all');
      setToken(r.token);
      setUser((u) => ({ ...u })); // lets the app pick up the new expiry time
      await load();
      notify({ kind: 'success', title: 'Done', message: r.message });
    } catch (e) {
      notify({ kind: 'error', title: 'Could not log out other devices', message: e.message });
    } finally {
      setBusy(false);
    }
  };

  const left = info ? Math.max(0, info.secondsLeft - Math.floor((now - loadedAt) / 1000)) : 0;

  return (
    <div className="page narrow">
      <div className="page-head">
        <div>
          <h1>Login session</h1>
          <p className="muted">Details of the JWT (JSON Web Token) that keeps you logged in on this device.</p>
        </div>
        <Link to="/settings" className="btn btn-ghost btn-sm">Back to settings</Link>
      </div>

      {error && <div className="alert alert-error" role="alert">{error}</div>}

      <section className="card">
        <h3>Current token</h3>
        {!info ? (
          <div className="center-block"><div className="spinner" /></div>
        ) : (
          <table className="table">
            <tbody>
              <tr><th>Logged in as</th><td>{user.name}</td></tr>
              <tr><th>Role</th><td>{info.role}</td></tr>
              <tr><th>Issued</th><td>{fmt(info.issuedAt)}</td></tr>
              <tr><th>Expires</th><td>{fmt(info.expiresAt)}</td></tr>
              <tr><th>Time left</th><td><strong>{timeLeft(left)}</strong></td></tr>
              <tr><th>Signing algorithm</th><td>{info.algorithm}</td></tr>
              <tr><th>Issuer</th><td>{info.issuer}</td></tr>
              <tr><th>Token version</th><td>{info.tokenVersion}</td></tr>
            </tbody>
          </table>
        )}
      </section>

      <section className="card">
        <h3>How it works</h3>
        <ul className="rules">
          <li>When you log in, the server signs a token with a secret key that only the server knows.</li>
          <li>Your browser sends the token with every request. The server checks the signature and the expiry time before it answers.</li>
          <li>When the token expires, you are logged out and need to log in again.</li>
          <li>Changing your password, or using the button below, raises the token version so older tokens stop working.</li>
        </ul>
      </section>

      <section className="card">
        <h3>Log out of all devices</h3>
        <p className="muted">Use this if you logged in on a shared phone or computer. Every other login stops working straight away. This device stays logged in.</p>
        <div>
          <button className="btn btn-primary" onClick={logoutAll} disabled={busy}>
            {busy ? 'Working…' : 'Log out of all other devices'}
          </button>
        </div>
      </section>
    </div>
  );
}

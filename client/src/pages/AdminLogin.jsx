import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthShell from '../components/AuthShell.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function AdminLogin() {
  const { adminLogin } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ phone: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.phone.trim() || !form.password) return setError('Enter your phone number and password');
    setBusy(true);
    try {
      await adminLogin(form.phone, form.password);
      navigate('/admin', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      title="Admin sign in"
      subtitle="For the site administrator. Regular users log in on the main page."
      footer={<Link to="/login">Back to user log in</Link>}
    >
      {error && <div className="alert alert-error" role="alert">{error}</div>}
      <form onSubmit={submit} className="form" noValidate>
        <label className="field">
          <span>Admin phone number</span>
          <input type="tel" inputMode="tel" autoComplete="username" value={form.phone} onChange={set('phone')} autoFocus />
        </label>
        <label className="field">
          <span>Password</span>
          <input type="password" autoComplete="current-password" value={form.password} onChange={set('password')} />
        </label>
        <button className="btn btn-primary btn-block" disabled={busy}>
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </AuthShell>
  );
}

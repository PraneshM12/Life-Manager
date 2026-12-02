import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthShell from '../components/AuthShell.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', age: '', phone: '', password: '', confirm: '', smsEnabled: true, agree: false });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    const age = Number(form.age);
    if (form.name.trim().length < 2) return setError('Please enter your name');
    if (!Number.isInteger(age) || age < 5 || age > 120) return setError('Please enter a valid age');
    if (form.phone.replace(/\D/g, '').length < 10) return setError('Please enter a valid phone number');
    if (form.password.length < 6) return setError('Password must be at least 6 characters');
    if (form.password !== form.confirm) return setError('Passwords do not match');
    if (!form.agree) return setError('Please accept the terms and the privacy policy to continue');

    setBusy(true);
    try {
      let timezone;
      try {
        timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      } catch {
        /* the server falls back to its default timezone */
      }
      await register({
        name: form.name.trim(),
        age,
        phone: form.phone,
        password: form.password,
        smsEnabled: form.smsEnabled,
        timezone,
      });
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      title="Create your account"
      subtitle="Your phone number is used to log in and to reset your password by SMS."
      footer={
        <>
          Already have an account? <Link to="/login">Log in</Link>
        </>
      }
    >
      {error && <div className="alert alert-error" role="alert">{error}</div>}

      <form onSubmit={submit} className="form" noValidate>
        <label className="field">
          <span>Name</span>
          <input type="text" autoComplete="name" placeholder="Your name" value={form.name} onChange={set('name')} autoFocus />
        </label>

        <div className="grid-2">
          <label className="field">
            <span>Age</span>
            <input type="number" inputMode="numeric" min="5" max="120" placeholder="21" value={form.age} onChange={set('age')} />
          </label>
          <label className="field">
            <span>Phone number</span>
            <input type="tel" inputMode="tel" autoComplete="tel" placeholder="98765 43210" value={form.phone} onChange={set('phone')} />
          </label>
        </div>

        <label className="field">
          <span>Password</span>
          <input type="password" autoComplete="new-password" placeholder="At least 6 characters" value={form.password} onChange={set('password')} />
        </label>

        <label className="field">
          <span>Confirm password</span>
          <input type="password" autoComplete="new-password" placeholder="Type it again" value={form.confirm} onChange={set('confirm')} />
        </label>

        <label className="check-row">
          <input type="checkbox" checked={form.smsEnabled} onChange={(e) => setForm((f) => ({ ...f, smsEnabled: e.target.checked }))} />
          <span>Text me a good-morning message and an evening summary (you can change this in Settings)</span>
        </label>

        <label className="check-row">
          <input type="checkbox" checked={form.agree} onChange={(e) => setForm((f) => ({ ...f, agree: e.target.checked }))} />
          <span>
            I have read and accept the <Link to="/terms" target="_blank">terms and conditions</Link> and the{' '}
            <Link to="/privacy" target="_blank">privacy policy</Link>
          </span>
        </label>

        <button className="btn btn-primary btn-block" disabled={busy}>
          {busy ? 'Creating account…' : 'Create account'}
        </button>
      </form>
    </AuthShell>
  );
}

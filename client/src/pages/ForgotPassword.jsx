import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthShell from '../components/AuthShell.jsx';
import { api } from '../api.js';

const RESEND_SECONDS = 60;

export default function ForgotPassword() {
  const navigate = useNavigate();
  const [step, setStep] = useState('phone'); // phone -> code
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [info, setInfo] = useState('');
  const [devCode, setDevCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const sendCode = async (e) => {
    e?.preventDefault();
    setError('');
    if (phone.replace(/\D/g, '').length < 10) return setError('Please enter a valid phone number');
    setBusy(true);
    try {
      const r = await api.post('/auth/forgot', { phone });
      setInfo(r.message);
      setDevCode(r.devCode || '');
      setStep('code');
      setCooldown(RESEND_SECONDS);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const resetPassword = async (e) => {
    e.preventDefault();
    setError('');
    if (!/^\d{6}$/.test(code.trim())) return setError('Enter the 6-digit code from your SMS');
    if (password.length < 6) return setError('Password must be at least 6 characters');
    if (password !== confirm) return setError('Passwords do not match');
    setBusy(true);
    try {
      const r = await api.post('/auth/reset', { phone, code: code.trim(), newPassword: password });
      navigate('/login', { replace: true, state: { message: r.message } });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      title="Reset your password"
      subtitle={step === 'phone' ? 'Enter your phone number and we will text you a 6-digit code.' : 'Enter the code we sent and choose a new password.'}
      footer={<Link to="/login">Back to log in</Link>}
    >
      {error && <div className="alert alert-error" role="alert">{error}</div>}

      {step === 'phone' && (
        <form onSubmit={sendCode} className="form" noValidate>
          <label className="field">
            <span>Phone number</span>
            <input type="tel" inputMode="tel" autoComplete="tel" placeholder="98765 43210" value={phone} onChange={(e) => setPhone(e.target.value)} autoFocus />
          </label>
          <button className="btn btn-primary btn-block" disabled={busy}>
            {busy ? 'Sending…' : 'Send code'}
          </button>
        </form>
      )}

      {step === 'code' && (
        <form onSubmit={resetPassword} className="form" noValidate>
          {info && <div className="alert alert-info">{info}</div>}
          {devCode && (
            <div className="alert alert-dev">
              <strong>Development mode:</strong> no real SMS was sent. Your code is <code>{devCode}</code> (it is also printed in the server terminal).
            </div>
          )}

          <label className="field">
            <span>6-digit code</span>
            <input
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="123456"
              className="code-input"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              autoFocus
            />
          </label>

          <label className="field">
            <span>New password</span>
            <input type="password" autoComplete="new-password" placeholder="At least 6 characters" value={password} onChange={(e) => setPassword(e.target.value)} />
          </label>

          <label className="field">
            <span>Confirm new password</span>
            <input type="password" autoComplete="new-password" placeholder="Type it again" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          </label>

          <button className="btn btn-primary btn-block" disabled={busy}>
            {busy ? 'Updating…' : 'Update password'}
          </button>

          <button type="button" className="link-btn center" disabled={cooldown > 0 || busy} onClick={sendCode}>
            {cooldown > 0 ? `Resend code in ${cooldown}s` : 'Resend code'}
          </button>
        </form>
      )}
    </AuthShell>
  );
}

import { IconClose } from './Icons.jsx';
import { useState } from 'react';
import { api } from '../api.js';
import { useToast } from '../context/ToastContext.jsx';
import { REMINDER_OPTIONS, fromMinutes, toDateStr, toMinutes } from '../utils.js';

// Suggest "next quarter hour" for start and +1 hour for end
function defaultTimes() {
  const d = new Date();
  const start = Math.min(Math.ceil((d.getHours() * 60 + d.getMinutes() + 1) / 15) * 15, 22 * 60);
  const end = Math.min(start + 60, 23 * 60 + 59);
  return { startTime: fromMinutes(start), endTime: fromMinutes(end) };
}

// Add / edit modal used for both tasks and goals
export default function ActivityForm({ kind, initial, defaultDate, onClose, onSaved }) {
  const isGoal = kind === 'goal';
  const editing = Boolean(initial);
  const { notify } = useToast();

  const [form, setForm] = useState(() =>
    initial
      ? {
          title: initial.title,
          notes: initial.notes || '',
          date: initial.date,
          startTime: initial.startTime,
          endTime: initial.endTime,
          reminderMinutes: initial.reminderMinutes,
          priority: initial.priority,
          target: initial.target,
          unit: initial.unit || '',
        }
      : {
          title: '',
          notes: '',
          date: defaultDate || toDateStr(),
          ...defaultTimes(),
          reminderMinutes: 5,
          priority: 'medium',
          target: 1,
          unit: '',
        }
  );
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.title.trim()) return setError('Please enter a title');
    if (!form.date) return setError('Please choose a date');
    if (!form.startTime || !form.endTime) return setError('Please set a start and end time');
    if (toMinutes(form.endTime) <= toMinutes(form.startTime)) return setError('End time must be after the start time');
    if (isGoal && (!(Number(form.target) >= 1))) return setError('Target must be 1 or more');

    const body = {
      title: form.title.trim(),
      notes: form.notes.trim(),
      date: form.date,
      startTime: form.startTime,
      endTime: form.endTime,
      reminderMinutes: Number(form.reminderMinutes),
      priority: form.priority,
      ...(isGoal ? { target: Number(form.target), unit: form.unit.trim() } : {}),
    };

    setBusy(true);
    try {
      const base = `/${kind}s`;
      const r = editing ? await api.put(`${base}/${initial.id}`, body) : await api.post(base, body);
      notify({ kind: 'success', title: editing ? 'Saved' : isGoal ? 'Goal added' : 'Task added', duration: 2500 });
      window.dispatchEvent(new Event('lm:activities-changed'));
      onSaved(r.item);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={editing ? `Edit ${kind}` : `New ${kind}`} onMouseDown={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3>{editing ? `Edit ${kind}` : isGoal ? 'Set a goal' : 'Add a task'}</h3>
          <button className="icon-btn" onClick={onClose} aria-label="Close"><IconClose size={18} /></button>
        </div>

        {error && <div className="alert alert-error" role="alert">{error}</div>}

        <form onSubmit={submit} className="form" noValidate>
          <label className="field">
            <span>{isGoal ? 'What do you want to achieve?' : 'What needs to be done?'}</span>
            <input
              type="text"
              maxLength={120}
              placeholder={isGoal ? 'e.g. Read 20 pages' : 'e.g. Submit assignment'}
              value={form.title}
              onChange={set('title')}
              autoFocus
            />
          </label>

          {isGoal && (
            <div className="grid-2">
              <label className="field">
                <span>Daily target</span>
                <input type="number" min="1" step="any" value={form.target} onChange={set('target')} />
              </label>
              <label className="field">
                <span>Unit (optional)</span>
                <input type="text" maxLength={20} placeholder="pages, km, glasses…" value={form.unit} onChange={set('unit')} />
              </label>
            </div>
          )}

          <label className="field">
            <span>Date</span>
            <input type="date" value={form.date} onChange={set('date')} />
          </label>

          <div className="grid-2">
            <label className="field">
              <span>Start time</span>
              <input type="time" value={form.startTime} onChange={set('startTime')} />
            </label>
            <label className="field">
              <span>End time (deadline)</span>
              <input type="time" value={form.endTime} onChange={set('endTime')} />
            </label>
          </div>

          <div className="grid-2">
            <label className="field">
              <span>Remind me</span>
              <select value={form.reminderMinutes} onChange={set('reminderMinutes')}>
                {REMINDER_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Priority</span>
              <select value={form.priority} onChange={set('priority')}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </label>
          </div>

          <label className="field">
            <span>Notes (optional)</span>
            <textarea rows={2} maxLength={500} value={form.notes} onChange={set('notes')} />
          </label>

          <p className="hint">Finish before the end time to earn {isGoal ? '25' : '10'} points.</p>

          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button className="btn btn-primary" disabled={busy}>
              {busy ? 'Saving…' : editing ? 'Save changes' : isGoal ? 'Add goal' : 'Add task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

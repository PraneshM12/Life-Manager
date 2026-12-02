import { createContext, useCallback, useContext, useState } from 'react';
import { Link } from 'react-router-dom';
import { IconClose } from '../components/Icons.jsx';

const ToastContext = createContext(null);

export const useToast = () => useContext(ToastContext);

let nextId = 0;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => setToasts((list) => list.filter((t) => t.id !== id)), []);

  // kind: info | success | error | warn | reward | reminder
  const notify = useCallback(
    ({ title, message, kind = 'info', duration = 6000, to }) => {
      const id = ++nextId;
      setToasts((list) => [...list.slice(-3), { id, title, message, kind, to }]);
      if (duration) setTimeout(() => dismiss(id), duration);
    },
    [dismiss]
  );

  // Called after completing a task/goal with the reward object from the server
  const celebrate = useCallback(
    (reward) => {
      if (!reward) return;
      if (reward.onTime) {
        const bonus = reward.streakBonus ? `Includes +${reward.streakBonus} streak bonus. ` : '';
        const level = reward.levelUp ? `Level up! You are now level ${reward.level}.` : 'Finished in time. Keep it going!';
        notify({ kind: 'reward', title: `+${reward.total} points`, message: bonus + level, duration: 7000 });
      } else {
        notify({
          kind: 'warn',
          title: 'Completed late',
          message: 'The time window had passed, so no points this time. Try to finish inside the window next time.',
          duration: 7000,
        });
      }
    },
    [notify]
  );

  return (
    <ToastContext.Provider value={{ notify, celebrate }}>
      {children}
      <div className="toast-stack" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast toast-${t.kind}`}>
            <div className="toast-body">
              {t.title && <strong>{t.title}</strong>}
              {t.message && <span>{t.message}</span>}
              {t.to && (
                <Link to={t.to} onClick={() => dismiss(t.id)} className="toast-link">
                  Open
                </Link>
              )}
            </div>
            <button className="toast-close" onClick={() => dismiss(t.id)} aria-label="Dismiss">
              <IconClose size={16} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

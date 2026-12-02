import { useEffect } from 'react';
import { api } from '../api.js';
import { useToast } from '../context/ToastContext.jsx';
import { fmtTime, money, nowTime, toDateStr, toMinutes } from '../utils.js';

const FIRED_KEY = 'lm_fired';

// Remembers which alerts were already shown today (survives page refreshes, resets each day)
const loadFired = (date) => {
  try {
    const saved = JSON.parse(localStorage.getItem(FIRED_KEY));
    if (saved && saved.date === date) return saved;
  } catch {
    /* ignore */
  }
  return { date, keys: {} };
};
const saveFired = (state) => {
  try {
    localStorage.setItem(FIRED_KEY, JSON.stringify(state));
  } catch {
    /* ignore */
  }
};

function beep() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = 880;
    gain.gain.value = 0.08;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    setTimeout(() => {
      osc.stop();
      ctx.close();
    }, 250);
  } catch {
    /* browsers may block sound until the user has interacted with the page */
  }
}

function browserNotification(title, body) {
  try {
    if ('Notification' in window && Notification.permission === 'granted') new Notification(title, { body });
  } catch {
    /* ignore */
  }
}

// Watches today's tasks/goals and the clock. Works while the app is open in a browser tab.
export default function useReminders(user) {
  const { notify } = useToast();
  const dayEndTime = user?.dayEndTime;
  const userId = user?.id;

  useEffect(() => {
    if (!userId) return undefined;

    let items = [];
    let cancelled = false;

    const alertUser = (title, message, to) => {
      notify({ kind: 'reminder', title, message, to, duration: 12000 });
      browserNotification(title, message);
      beep();
    };

    const load = async () => {
      try {
        const date = toDateStr();
        const [tasks, goals] = await Promise.all([api.get(`/tasks?date=${date}`), api.get(`/goals?date=${date}`)]);
        if (!cancelled) items = [...tasks.items, ...goals.items];
      } catch {
        /* server temporarily unreachable - try again on the next poll */
      }
    };

    const check = () => {
      const date = toDateStr();
      const now = toMinutes(nowTime());
      const state = loadFired(date);
      const mark = (key) => {
        state.keys[key] = 1;
        saveFired(state);
      };

      items.forEach((it) => {
        if (it.status !== 'pending' || it.date !== date) return;
        const label = it.kind === 'goal' ? 'Goal' : 'Task';
        const start = toMinutes(it.startTime);
        const end = toMinutes(it.endTime);
        const remindAt = start - it.reminderMinutes;

        if (now >= remindAt && now < end && !state.keys[`${it.id}:start`]) {
          mark(`${it.id}:start`);
          const message =
            now >= start
              ? `${label} is on now (${fmtTime(it.startTime)} to ${fmtTime(it.endTime)}). Finish it in time to earn points.`
              : `${label} starts at ${fmtTime(it.startTime)}. Get ready!`;
          alertUser(it.title, message, it.kind === 'goal' ? '/goals' : '/tasks');
        }

        if (now >= end && !state.keys[`${it.id}:end`]) {
          mark(`${it.id}:end`);
          if (now - end <= 10) {
            alertUser(
              `Time is up: ${it.title}`,
              `The window ended at ${fmtTime(it.endTime)}. Finishing now will not earn points.`,
              it.kind === 'goal' ? '/goals' : '/tasks'
            );
          }
        }
      });

      // End-of-day spending summary
      if (dayEndTime && now >= toMinutes(dayEndTime) && !state.keys.dayend) {
        mark('dayend');
        api
          .get(`/expenses/summary/day?date=${date}`)
          .then((s) => {
            const message =
              s.count === 0
                ? 'You have not logged any spending today. Add it now to see your insights.'
                : `You spent ${money(s.total)} today across ${s.count} ${s.count === 1 ? 'entry' : 'entries'}. Open to see your insights.`;
            alertUser('Your day in spending', message, '/expenses');
          })
          .catch(() => {});
      }
    };

    const refresh = () => load().then(check);
    refresh();

    const poll = setInterval(load, 60 * 1000); // re-fetch today's items
    const tick = setInterval(check, 15 * 1000); // look at the clock
    window.addEventListener('lm:activities-changed', refresh);

    return () => {
      cancelled = true;
      clearInterval(poll);
      clearInterval(tick);
      window.removeEventListener('lm:activities-changed', refresh);
    };
  }, [userId, dayEndTime, notify]);
}

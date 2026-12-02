import { useCallback } from 'react';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { nowTime, toDateStr } from '../utils.js';

// Shared by every screen that can tick off a task/goal or change goal progress.
// The browser sends its own local date/time so "completed in time" uses YOUR clock.
export default function useCompletion() {
  const { setUser } = useAuth();
  const { notify, celebrate } = useToast();

  const run = useCallback(
    async (call) => {
      try {
        const r = await call({ localDate: toDateStr(), localTime: nowTime() });
        setUser(r.user);
        if (r.reward) celebrate(r.reward);
        window.dispatchEvent(new Event('lm:activities-changed'));
        return r.item;
      } catch (e) {
        notify({ kind: 'error', title: 'Could not update', message: e.message });
        return null;
      }
    },
    [setUser, celebrate, notify]
  );

  // tick / un-tick
  const toggle = useCallback(
    (item) => {
      const base = `/${item.kind}s/${item.id}`;
      return run((clock) =>
        item.status === 'completed' ? api.patch(`${base}/reopen`, clock) : api.patch(`${base}/complete`, clock)
      );
    },
    [run]
  );

  // goals only
  const setProgress = useCallback(
    (item, progress) => run((clock) => api.patch(`/goals/${item.id}/progress`, { ...clock, progress })),
    [run]
  );

  return { toggle, setProgress };
}

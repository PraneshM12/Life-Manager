import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import useReminders from '../hooks/useReminders.js';
import BrandMark from './BrandMark.jsx';
import { IconBell, IconCalendar, IconDashboard, IconExpenses, IconGoals, IconSettings, IconTasks } from './Icons.jsx';

const NAV = [
  { to: '/', label: 'Dashboard', Icon: IconDashboard, end: true },
  { to: '/tasks', label: 'Tasks', Icon: IconTasks },
  { to: '/goals', label: 'Goals', Icon: IconGoals },
  { to: '/expenses', label: 'Expenses', Icon: IconExpenses },
  { to: '/calendar', label: 'Calendar', Icon: IconCalendar },
  { to: '/settings', label: 'Settings', Icon: IconSettings },
];

const canAskForNotifications = () =>
  typeof window !== 'undefined' &&
  'Notification' in window &&
  Notification.permission === 'default' &&
  localStorage.getItem('lm_notif_dismissed') !== '1';

export default function Layout() {
  const { user, logout } = useAuth();
  const [showBanner, setShowBanner] = useState(canAskForNotifications);

  useReminders(user);

  const enableNotifications = async () => {
    try {
      await Notification.requestPermission();
    } catch {
      /* ignore */
    }
    setShowBanner(false);
  };

  const dismissBanner = () => {
    localStorage.setItem('lm_notif_dismissed', '1');
    setShowBanner(false);
  };

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <BrandMark />
          <span className="brand-text">Life Manager</span>
        </div>
        <nav className="nav" aria-label="Main">
          {NAV.map(({ to, label, Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
              <Icon size={20} />
              <span className="nav-label">{label}</span>
            </NavLink>
          ))}
        </nav>
        <button className="btn btn-ghost logout" onClick={logout}>
          Log out
        </button>
      </aside>

      <div className="main">
        <header className="topbar">
          <div className="topbar-user">
            <span className="avatar" aria-hidden="true">{user.name.slice(0, 1).toUpperCase()}</span>
            <div>
              <strong>{user.name}</strong>
              <small className="muted">
                Level {user.level} · {user.rank}
              </small>
            </div>
          </div>
          <div className="chips">
            <span className="chip chip-points" title="Reward points">{user.points} pts</span>
            <span className="chip chip-streak" title="Days in a row with an on-time reward">{user.streak} day streak</span>
          </div>
        </header>

        {showBanner && (
          <div className="banner">
            <span className="banner-text">
              <IconBell size={18} /> Turn on browser notifications so reminders reach you even when this tab is in the background.
            </span>
            <div className="row-gap">
              <button className="btn btn-primary btn-sm" onClick={enableNotifications}>Enable</button>
              <button className="btn btn-ghost btn-sm" onClick={dismissBanner}>Not now</button>
            </div>
          </div>
        )}

        <div className="content">
          <Outlet />
        </div>

        <footer className="site-footer">
          <Link to="/privacy">Privacy policy</Link>
          <Link to="/terms">Terms and conditions</Link>
        </footer>
      </div>
    </div>
  );
}

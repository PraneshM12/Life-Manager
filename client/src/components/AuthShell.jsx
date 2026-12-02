import { Link } from 'react-router-dom';
import BrandMark from './BrandMark.jsx';

// Shared frame for the login / register / forgot-password screens
export default function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="auth-page">
      <aside className="auth-hero">
        <div className="brand brand-lg">
          <BrandMark size={32} /> Life Manager
        </div>
        <h2>One place for your tasks, goals and spending.</h2>
        <p className="hero-lead">
          Give each task or goal a start and end time. Finish inside the window and you earn points and build a streak.
          Log what you spend and see it by day, week and month.
        </p>
        <img className="hero-art" src="/images/planner-lines.svg" alt="" width="420" height="300" />
        <ul className="hero-points">
          <li>Tasks and goals with reminders</li>
          <li>Expense log with daily insights and trends</li>
          <li>Optional morning and evening text messages</li>
        </ul>
      </aside>

      <main className="auth-card-wrap">
        <div className="auth-card">
          <div className="brand brand-sm">
            <BrandMark /> Life Manager
          </div>
          <h1>{title}</h1>
          {subtitle && <p className="muted">{subtitle}</p>}
          {children}
          {footer && <div className="auth-footer">{footer}</div>}
          <div className="legal-links">
            <Link to="/privacy">Privacy policy</Link>
            <Link to="/terms">Terms and conditions</Link>
            <Link to="/admin/login">Admin</Link>
          </div>
        </div>
      </main>
    </div>
  );
}

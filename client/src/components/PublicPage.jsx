import { Link } from 'react-router-dom';
import BrandMark from './BrandMark.jsx';

// Frame for pages anyone can open without logging in (privacy policy, terms)
export default function PublicPage({ title, updated, children }) {
  return (
    <div className="public-page">
      <header className="public-head">
        <Link to="/login" className="brand">
          <BrandMark /> Life Manager
        </Link>
        <Link to="/login" className="small-link">Back to the app</Link>
      </header>
      <main className="public-body">
        <article className="legal">
          <h1>{title}</h1>
          <p className="muted">Last updated: {updated}</p>
          {children}
        </article>
      </main>
      <footer className="site-footer">
        <Link to="/privacy">Privacy policy</Link>
        <Link to="/terms">Terms and conditions</Link>
      </footer>
    </div>
  );
}

export const CONTACT_EMAIL = import.meta.env.VITE_CONTACT_EMAIL || '';

export function ContactLine() {
  return CONTACT_EMAIL ? (
    <p>
      Write to <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
    </p>
  ) : (
    <p>Use the contact address published by the site owner where you found this app.</p>
  );
}

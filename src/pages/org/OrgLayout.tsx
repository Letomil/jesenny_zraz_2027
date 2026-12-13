import { useState } from 'react';
import { Navigate, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../lib/auth';

const NAV = [
  { to: '/org', label: 'Prehľad', end: true },
  { to: '/org/harmonogram', label: 'Harmonogram' },
  { to: '/org/atrakcie', label: 'Atrakcie' },
  { to: '/org/trasy', label: 'Trasy' },
  { to: '/org/prihlasky', label: 'Prihlášky' },
  { to: '/org/ubytovanie', label: 'Ubytovanie' },
  { to: '/org/ulohy', label: 'Úlohy' },
  { to: '/org/qr', label: 'QR kódy' },
  { to: '/org/nastavenia', label: 'Nastavenia' },
];

export default function OrgLayout() {
  const { session, organizer, loading, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const loc = useLocation();

  if (loading)
    return (
      <div className="center-page">
        <p className="muted">Načítavam…</p>
      </div>
    );
  if (!session) return <Navigate to="/org/prihlasenie" replace />;
  if (!organizer)
    return (
      <div className="center-page">
        <div className="card narrow">
          <h1>Nemáš prístup</h1>
          <p>
            E-mail <b>{session.user.email}</b> nie je v zozname organizátorov. Požiadaj správcu, nech ťa pridá v
            Nastaveniach.
          </p>
          <button onClick={signOut}>Odhlásiť</button>
        </div>
      </div>
    );

  return (
    <div className="org">
      <header className="topbar no-print">
        <button className="icon menu-btn" onClick={() => setOpen(!open)} aria-label="Menu">
          ☰
        </button>
        <span className="brand">
          Jesenný zraz <b>2027</b> · návod pre organizátorov
        </span>
        <span className="spacer" />
        <span className="who">{organizer.name}</span>
        <button onClick={signOut}>Odhlásiť</button>
      </header>
      <div className="org-body">
        <nav className={'sidenav no-print' + (open ? ' open' : '')} key={loc.pathname} onClick={() => setOpen(false)}>
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} className="numbered">
              {n.label}
            </NavLink>
          ))}
          <hr />
          <NavLink to="/" target="_blank">
            Verejná stránka ↗
          </NavLink>
        </nav>
        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

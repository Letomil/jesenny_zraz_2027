import { Link } from 'react-router-dom';
import { useSettings } from '../../lib/useSettings';
import { fmtDate } from '../../lib/format';

export default function Home() {
  const { settings, loading } = useSettings();
  return (
    <div className="public">
      <header className="hero">
        <div className="hero-inner">
          <p className="eyebrow">{settings?.club_name ?? 'Tatran Manet Klub Piešťany'}</p>
          <h1>{settings?.name ?? 'Jesenný zraz historických skútrov 2027'}</h1>
          {settings?.date_from && (
            <p className="hero-date">
              {fmtDate(settings.date_from)}
              {settings.date_to && settings.date_to !== settings.date_from && ` – ${fmtDate(settings.date_to)}`}
            </p>
          )}
          {settings?.place && <p className="hero-place">{settings.place}</p>}
          {!loading &&
            (settings?.registration_open ? (
              <Link to="/prihlaska" className="button primary big">
                Prihlásiť sa na zraz
              </Link>
            ) : (
              <p className="pill">Prihlasovanie zatiaľ nie je otvorené</p>
            ))}
        </div>
      </header>
      <main className="public-main">
        {settings?.intro && <section className="card pre">{settings.intro}</section>}
        {settings?.contact && (
          <section className="card">
            <h2>Kontakt</h2>
            <p className="pre">{settings.contact}</p>
          </section>
        )}
      </main>
      <footer className="public-footer">
        <Link to="/org">Pre organizátorov</Link>
      </footer>
    </div>
  );
}

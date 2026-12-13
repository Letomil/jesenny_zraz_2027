import { Link } from 'react-router-dom';
import { useSettings } from '../../lib/useSettings';
import { fmtDate } from '../../lib/format';
import { ScooterArt } from '../../components/ScooterArt';
import { ManetLogo, MountainBadge } from '../../components/Brand';

export default function Home() {
  const { settings, loading } = useSettings();
  return (
    <div className="public">
      <header className="poster">
        <div className="poster-inner">
          <ManetLogo size={74} color="var(--red)" className="poster-logo" />
          <div className="poster-head">
            <MountainBadge title={settings?.name ?? 'Jesenný zraz historických skútrov 2027'} />
            <ul className="poster-facts">
              {settings?.date_from && (
                <li>
                  {fmtDate(settings.date_from)}
                  {settings.date_to && settings.date_to !== settings.date_from && ` – ${fmtDate(settings.date_to)}`}
                </li>
              )}
              {settings?.place && <li>{settings.place}</li>}
              <li>pre všetky historické skútre</li>
            </ul>
            <p className="poster-script">Tatran Manet Klub</p>
            <p className="poster-with">
              v spolupráci so{' '}
              <a href="https://www.skutrklub.cz/" target="_blank" rel="noreferrer">
                Skutr Klubom CZ
              </a>
            </p>
          </div>
          <figure className="poster-art">
            <ScooterArt />
            <figcaption>Obr. 1. Skúter TATRAN S 125.</figcaption>
          </figure>
          <div className="poster-cta">
            {!loading &&
              (settings?.registration_open ? (
                <Link to="/prihlaska" className="button primary big">
                  Prihlásiť sa na zraz
                </Link>
              ) : (
                <p className="pill">Prihlasovanie zatiaľ nie je otvorené</p>
              ))}
          </div>
        </div>
        <p className="poster-band">S K Ú T R E &nbsp;•&nbsp; J A Z D A &nbsp;•&nbsp; Z R A Z</p>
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
      <footer className="back-cover">
        <div className="back-stripes" aria-hidden="true" />
        <p className="back-title">Tatran Manet Klub · Skutr Klub CZ</p>
        <Link to="/org">Pre organizátorov</Link>
      </footer>
    </div>
  );
}

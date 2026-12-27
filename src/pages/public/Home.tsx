import { Link } from 'react-router-dom';
import { useSettings } from '../../lib/useSettings';
import { fmtDate } from '../../lib/format';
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
                  {settings.date_to && settings.date_to !== settings.date_from && `\u00a0– ${fmtDate(settings.date_to)}`}
                </li>
              )}
              {settings?.place && <li>{settings.place}</li>}
              <li>pre všetky československé historické skútre</li>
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
            <svg className="poster-rings" viewBox="0 0 1000 700" aria-hidden="true">
              <g fill="none" stroke="var(--cream)">
                <ellipse cx="520" cy="380" rx="470" ry="300" strokeWidth="38" />
                <ellipse cx="520" cy="380" rx="350" ry="222" strokeWidth="26" />
                <ellipse cx="520" cy="380" rx="235" ry="148" strokeWidth="16" />
                <ellipse cx="520" cy="380" rx="125" ry="78" strokeWidth="10" />
              </g>
            </svg>
            <img
              src={`${import.meta.env.BASE_URL}img/tatran-s125-obr1.png`}
              alt="Skúter Tatran S 125 – ilustrácia z návodu na obsluhu, 1965"
            />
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

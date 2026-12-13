import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { supabase, errMsg } from '../../lib/supabase';
import { useSettings } from '../../lib/useSettings';
import { money } from '../../lib/format';
import { FieldGrid, type FieldDef } from '../../components/ui';
import { ManetLogo, MountainBadge } from '../../components/Brand';

const fields: FieldDef[] = [
  { key: 'first_name', label: 'Meno', required: true },
  { key: 'last_name', label: 'Priezvisko', required: true },
  { key: 'email', label: 'E-mail', type: 'email', required: true },
  { key: 'phone', label: 'Telefón', type: 'tel' },
  { key: 'persons', label: 'Počet osôb (vrátane teba)', type: 'number', required: true },
  { key: 'companions', label: 'Mená ďalších osôb (spolujazdci, rodina)', type: 'textarea', full: true },
  { key: 'arrival_date', label: 'Prídem', type: 'date' },
  { key: 'departure_date', label: 'Odídem', type: 'date' },
  { key: 'roommate_wish', label: 'S kým chceš bývať na izbe', full: true },
  { key: 'meals', label: 'Strava', placeholder: 'bežná, vegetariánska, bezlepková…' },
  { key: 'tshirt_sizes', label: 'Veľkosti tričiek', placeholder: 'pre každú osobu, napr. L, M' },
  { key: 'note', label: 'Poznámka', type: 'textarea', full: true },
];

type Form = Record<string, string | number | boolean | null | undefined>;

export default function RegistrationForm() {
  const { settings, loading } = useSettings();
  const [form, setForm] = useState<Form>({ persons: 1 });
  const [website, setWebsite] = useState('');
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    const { error } = await supabase.rpc('submit_registration', { p: { ...form, website } });
    setBusy(false);
    if (error) setErr(errMsg(error));
    else setDone(true);
  };

  if (loading) return <div className="center-page muted">Načítavam…</div>;

  const fee = settings?.fee_per_person ? Number(form.persons || 1) * settings.fee_per_person : null;

  return (
    <div className="public">
      <header className="poster small">
        <div className="poster-inner">
          <Link to="/" aria-label="Späť na úvod">
            <ManetLogo size={56} color="var(--red)" className="poster-logo" />
          </Link>
          <div className="poster-head">
            <MountainBadge title="Prihláška na zraz" sub={settings?.name} />
          </div>
        </div>
      </header>
      <main className="public-main">
        <p>
          <Link to="/">← Späť na úvod</Link>
        </p>
        {done ? (
          <section className="card">
            <h1>Ďakujeme, prihláška je odoslaná!</h1>
            <p>
              Organizátori ju skontrolujú a ozvú sa ti. Pred zrazom dostaneš osobný QR kód s programom, trasami a informáciami o
              ubytovaní.
            </p>
            {fee != null && fee > 0 && (
              <div className="pay-box">
                <b>Platba: {money(fee)}</b>
                {settings?.iban && (
                  <div>
                    IBAN: <code>{settings.iban}</code>
                  </div>
                )}
                {settings?.payment_note && <div className="pre">{settings.payment_note}</div>}
              </div>
            )}
          </section>
        ) : !settings?.registration_open ? (
          <section className="card">
            <h1>Prihlasovanie zatiaľ nie je otvorené</h1>
            <p>Skús to neskôr, prípadne kontaktuj organizátorov.</p>
          </section>
        ) : (
          <section className="card">
            <h2>Údaje účastníka</h2>
            <form onSubmit={submit}>
              <FieldGrid fields={fields} value={form} set={(p) => setForm((f) => ({ ...f, ...p }))} />
              {/* pole proti robotom – ľudia ho nevidia */}
              <input className="hp" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} aria-hidden="true" />
              {fee != null && fee > 0 && <p>Účastnícky poplatok: <b>{money(fee)}</b></p>}
              <label className="check">
                <input type="checkbox" required checked={consent} onChange={(e) => setConsent(e.target.checked)} /> Súhlasím so spracovaním
                osobných údajov na účely organizácie zrazu. *
              </label>
              {err && <p className="error">{err}</p>}
              <button className="primary big" disabled={busy}>
                {busy ? 'Odosielam…' : 'Odoslať prihlášku'}
              </button>
            </form>
          </section>
        )}
      </main>
    </div>
  );
}

import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase, errMsg, linkError } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';
import { ManetLogo } from '../../components/Brand';

export default function Login() {
  const { session } = useAuth();
  const nav = useNavigate();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(linkError);

  useEffect(() => {
    if (session) nav('/org', { replace: true });
  }, [session, nav]);

  const sendLink = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim().toLowerCase(),
      options: { emailRedirectTo: window.location.origin + import.meta.env.BASE_URL },
    });
    setBusy(false);
    if (error) setErr(errMsg(error));
    else setStep('code');
  };

  const verify = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    const { error } = await supabase.auth.verifyOtp({ email: email.trim().toLowerCase(), token: code.trim(), type: 'email' });
    setBusy(false);
    if (error) setErr('Kód nesedí alebo už vypršal. ' + errMsg(error));
    else nav('/org', { replace: true });
  };

  return (
    <div className="center-page">
      <div className="card narrow title-page">
        <p className="title-small">Návod na obsluhu</p>
        <h1>Zrazu Tatran 2027</h1>
        <ManetLogo size={96} className="title-logo" />
        <table className="spec">
          <tbody>
            <tr>
              <td>Určené pre:</td>
              <td>organizátorov zrazu</td>
            </tr>
            <tr>
              <td>Výrobca:</td>
              <td>Tatran Manet Klub · Skutr Klub CZ</td>
            </tr>
          </tbody>
        </table>
        {step === 'email' ? (
          <form onSubmit={sendLink}>
            <p className="muted">Zadaj svoj e-mail. Pošleme ti odkaz na prihlásenie, heslo netreba.</p>
            <label className="field">
              <span>E-mail</span>
              <input type="email" required autoFocus value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
            {err && <p className="error">{err}</p>}
            <button className="primary block" disabled={busy}>
              {busy ? 'Posielam…' : 'Poslať prihlasovací e-mail'}
            </button>
          </form>
        ) : (
          <form onSubmit={verify}>
            <p>
              E-mail sme poslali na <b>{email}</b>. Klikni v ňom na odkaz <b>Log In</b> – môžeš ho otvoriť aj na
              mobile alebo v inom prehliadači. Ak e-mail nepríde do pár minút, pozri spam.
            </p>
            <label className="field">
              <span>Kód z e-mailu (ak ho e-mail obsahuje)</span>
              <input inputMode="numeric" autoComplete="one-time-code" required value={code} onChange={(e) => setCode(e.target.value)} />
            </label>
            {err && <p className="error">{err}</p>}
            <button className="primary block" disabled={busy}>
              {busy ? 'Overujem…' : 'Prihlásiť'}
            </button>
            <button type="button" className="link" onClick={() => setStep('email')}>
              Zadať iný e-mail
            </button>
          </form>
        )}
        <p className="muted small">
          <Link to="/">← Späť na úvod</Link>
        </p>
      </div>
    </div>
  );
}

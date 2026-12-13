import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase, errMsg } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';

export default function Login() {
  const { session } = useAuth();
  const nav = useNavigate();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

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
      <div className="card narrow">
        <h1>Prihlásenie organizátorov</h1>
        {step === 'email' ? (
          <form onSubmit={sendLink}>
            <p className="muted">Zadaj svoj e-mail. Pošleme ti odkaz a kód na prihlásenie, heslo netreba.</p>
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
              E-mail sme poslali na <b>{email}</b>. Klikni na odkaz v ňom, alebo sem opíš kód z e-mailu (hodí sa, keď
              e-mail čítaš na inom zariadení).
            </p>
            <label className="field">
              <span>Kód z e-mailu</span>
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

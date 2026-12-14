import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_KEY as string | undefined;

export const isConfigured = Boolean(url && key);

// „Implicit“ režim: odkaz z e-mailu nesie prihlásenie priamo v sebe, takže funguje
// v hocijakom prehliadači či zariadení (nielen tam, kde si človek e-mail vypýtal).
// Odkaz spracujeme sami nižšie – stránka používa #/cesty a nesmú sa pobiť.
export const supabase = createClient(url || 'http://localhost:54321', key || 'missing-key', {
  auth: { flowType: 'implicit', detectSessionInUrl: false, persistSession: true },
});

/** Chyba z odkazu v e-maile (napr. vypršaný odkaz), na zobrazenie na prihlasovacej stránke. */
export let linkError: string | null = null;

/**
 * Spracuje návrat z odkazu v e-maile (#access_token=… alebo #error=…).
 * Beží hneď pri načítaní, ešte pred smerovačom; tokeny hneď zmaže z adresy.
 */
export const linkSessionReady: Promise<void> = (async () => {
  const hash = window.location.hash.slice(1);
  if (!/(^|&)(access_token|error)=/.test(hash)) return;
  const p = new URLSearchParams(hash);
  const access_token = p.get('access_token');
  const refresh_token = p.get('refresh_token');
  const clean = (route: string) =>
    window.history.replaceState(null, '', window.location.pathname + window.location.search + route);
  if (access_token && refresh_token) {
    clean('#/org');
    const { error } = await supabase.auth.setSession({ access_token, refresh_token });
    if (error) linkError = 'Prihlásenie z odkazu zlyhalo: ' + error.message;
  } else {
    const code = p.get('error_code');
    linkError =
      code === 'otp_expired'
        ? 'Odkaz z e-mailu už vypršal alebo bol použitý. Vypýtaj si nový.'
        : 'Odkaz z e-mailu nefunguje: ' + (p.get('error_description') ?? p.get('error') ?? '');
    clean('#/org/prihlasenie');
  }
})();

/** Odkaz na stránku účastníka (z QR kódu). */
export const participantUrl = (token: string) =>
  `${window.location.origin}${import.meta.env.BASE_URL}#/u/${token}`;

export function errMsg(e: unknown): string {
  if (!e) return 'Neznáma chyba';
  if (typeof e === 'string') return e;
  if (typeof e === 'object' && 'message' in e) return String((e as { message: unknown }).message);
  return String(e);
}

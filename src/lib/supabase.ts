import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_KEY as string | undefined;

export const isConfigured = Boolean(url && key);

export const supabase = createClient(url || 'http://localhost:54321', key || 'missing-key', {
  auth: { flowType: 'pkce', detectSessionInUrl: true, persistSession: true },
});

/** Odkaz na stránku účastníka (z QR kódu). */
export const participantUrl = (token: string) =>
  `${window.location.origin}${import.meta.env.BASE_URL}#/u/${token}`;

export function errMsg(e: unknown): string {
  if (!e) return 'Neznáma chyba';
  if (typeof e === 'string') return e;
  if (typeof e === 'object' && 'message' in e) return String((e as { message: unknown }).message);
  return String(e);
}

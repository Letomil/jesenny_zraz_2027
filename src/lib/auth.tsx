import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase, linkSessionReady } from './supabase';
import type { Organizer } from './types';

interface AuthState {
  session: Session | null;
  organizer: Organizer | null;
  loading: boolean;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthState>({
  session: null,
  organizer: null,
  loading: true,
  signOut: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [sessionReady, setSessionReady] = useState(false);
  const [organizer, setOrganizer] = useState<Organizer | null>(null);
  const [orgLoading, setOrgLoading] = useState(true);

  useEffect(() => {
    // najprv dokonči prihlásenie z odkazu v e-maile, až potom zisťuj reláciu
    linkSessionReady
      .then(() => supabase.auth.getSession())
      .then(({ data }) => {
        setSession(data.session);
        setSessionReady(true);
      });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const email = session?.user.email?.toLowerCase();
  useEffect(() => {
    if (!sessionReady) return;
    if (!email) {
      setOrganizer(null);
      setOrgLoading(false);
      return;
    }
    setOrgLoading(true);
    supabase
      .from('organizers')
      .select('*')
      .eq('email', email)
      .maybeSingle()
      .then(({ data }) => {
        setOrganizer((data as Organizer) ?? null);
        setOrgLoading(false);
      });
  }, [email, sessionReady]);

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  return (
    <AuthContext.Provider value={{ session, organizer, loading: !sessionReady || orgLoading, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);

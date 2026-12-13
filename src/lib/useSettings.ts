import { useCallback, useEffect, useState } from 'react';
import { supabase } from './supabase';
import type { EventSettings } from './types';

export function useSettings() {
  const [settings, setSettings] = useState<EventSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const reload = useCallback(async () => {
    const { data } = await supabase.from('event_settings').select('*').eq('id', 1).maybeSingle();
    setSettings(data as EventSettings | null);
    setLoading(false);
  }, []);
  useEffect(() => {
    reload();
  }, [reload]);
  return { settings, loading, reload };
}

import { useCallback, useEffect, useState } from 'react';
import { supabase, errMsg } from './supabase';

const META = ['created_at', 'updated_at', 'updated_by'];

function clean<T extends object>(row: Partial<T>) {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(row)) if (!META.includes(k) && v !== undefined) out[k] = v;
  return out;
}

/** Načítanie a úpravy jednej tabuľky v Supabase. */
export function useTable<T extends object>(table: string, order = 'created_at', ascending = true) {
  const [rows, setRows] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    const { data, error } = await supabase.from(table).select('*').order(order, { ascending });
    if (error) setError(errMsg(error));
    else {
      setError(null);
      setRows((data ?? []) as T[]);
    }
    setLoading(false);
  }, [table, order, ascending]);

  useEffect(() => {
    reload();
  }, [reload]);

  const save = useCallback(
    async (row: Partial<T>) => {
      const body = clean(row);
      const { id, ...rest } = body;
      const res = id
        ? await supabase.from(table).update(rest).eq('id', id as string).select().single()
        : await supabase.from(table).insert(rest).select().single();
      if (res.error) throw new Error(errMsg(res.error));
      await reload();
      return res.data as T;
    },
    [table, reload],
  );

  const remove = useCallback(
    async (id: string) => {
      const { error } = await supabase.from(table).delete().eq('id', id);
      if (error) throw new Error(errMsg(error));
      await reload();
    },
    [table, reload],
  );

  return { rows, loading, error, reload, save, remove };
}

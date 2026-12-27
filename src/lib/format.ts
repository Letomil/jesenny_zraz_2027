import type { EventSettings, Registration, RegStatus, Status, TaskStatus } from './types';

type Labels<K extends string> = Record<K, { label: string; color: string }>;

export const STATUS: Labels<Status> = {
  navrh: { label: 'Návrh', color: '#6b7280' },
  dohodnute: { label: 'Dohodnuté', color: '#2563eb' },
  zaplatene: { label: 'Zaplatené', color: '#15803d' },
  zrusene: { label: 'Zrušené', color: '#b91c1c' },
};

export const REG_STATUS: Labels<RegStatus> = {
  nova: { label: 'Nová', color: '#d97706' },
  potvrdena: { label: 'Potvrdená', color: '#15803d' },
  zrusena: { label: 'Zrušená', color: '#b91c1c' },
};

export const TASK_STATUS: Labels<TaskStatus> = {
  todo: { label: 'Treba urobiť', color: '#d97706' },
  doing: { label: 'Rieši sa', color: '#2563eb' },
  done: { label: 'Hotovo', color: '#15803d' },
};

export const toOptions = <K extends string>(l: Labels<K>) =>
  (Object.keys(l) as K[]).map((value) => ({ value, label: l[value].label }));

export const money = (n: number | null | undefined) =>
  n == null ? '—' : Number(n).toLocaleString('sk-SK', { style: 'currency', currency: 'EUR' });

/** Vstupné na osobu: 0 je zadarmo, prázdne je nezadané. */
export const entryFee = (n: number | null | undefined) => (n != null && Number(n) === 0 ? 'zadarmo' : money(n));

export const km = (n: number | null | undefined) =>
  n == null ? '—' : `${Number(n).toLocaleString('sk-SK', { maximumFractionDigits: 1 })} km`;

export const fmtDate = (d: string | null | undefined, long = true) =>
  d
    ? new Date(d.slice(0, 10) + 'T00:00:00').toLocaleDateString(
        'sk-SK',
        long ? { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' } : { day: 'numeric', month: 'numeric', year: 'numeric' },
      )
    : '';

export const fmtShortDate = (d: string | null | undefined) => fmtDate(d, false);

/** „sobota 4. 9.“ */
export const fmtDay = (d: string) =>
  new Date(d.slice(0, 10) + 'T00:00:00').toLocaleDateString('sk-SK', { weekday: 'long', day: 'numeric', month: 'numeric' });

export const fmtTime = (t: string | null | undefined) => (t ? t.slice(0, 5) : '');

export const fmtDuration = (minutes: number) => {
  const total = Math.round(minutes);
  const h = Math.floor(total / 60);
  const m = total % 60;
  return h ? (m ? `${h} h ${m} min` : `${h} h`) : `${m} min`;
};

export const fmtStamp = (s: string | null | undefined) =>
  s ? new Date(s).toLocaleString('sk-SK', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';

/** Poplatok za prihlášku: zadaný ručne, inak osoby × poplatok z nastavení. */
export const regFee = (r: Registration, s: EventSettings | null) =>
  r.fee ?? r.persons * (s?.fee_per_person ?? 0);

export const fullName = (r: { first_name: string; last_name: string }) => `${r.first_name} ${r.last_name}`;

/** Vzdialenosť dvoch bodov vzdušnou čiarou v km. */
export function haversine(a: [number, number], b: [number, number]) {
  const R = 6371;
  const toRad = (x: number) => (x * Math.PI) / 180;
  const dLat = toRad(b[0] - a[0]);
  const dLng = toRad(b[1] - a[1]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a[0])) * Math.cos(toRad(b[0])) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Rozpočíta „L, M, 2x XL“ na počty veľkostí. */
export function countSizes(texts: (string | null)[]) {
  const counts: Record<string, number> = {};
  for (const t of texts) {
    if (!t) continue;
    for (const part of t.split(/[,;/]+/)) {
      const m = part.trim().toUpperCase().match(/^(\d+)\s*[X×]\s*(.+)$/);
      const n = m ? Number(m[1]) : 1;
      const size = (m ? m[2] : part).trim().toUpperCase();
      if (size) counts[size] = (counts[size] ?? 0) + n;
    }
  }
  return counts;
}

/** CSV pre Excel (bodkočiarka, UTF-8 s BOM). */
export function downloadCsv(filename: string, rows: (string | number | boolean | null | undefined)[][]) {
  const esc = (v: string | number | boolean | null | undefined) => {
    const s = v == null ? '' : String(v);
    return /[;"\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = '﻿' + rows.map((r) => r.map(esc).join(';')).join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}

export const mapsLink = (lat: number, lng: number) =>
  `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;

/** Slovenské tvary: 1 prihláška, 2 prihlášky, 5 prihlášok. */
export const plural = (n: number, one: string, few: string, many: string) =>
  `${n} ${n === 1 ? one : n >= 2 && n <= 4 ? few : many}`;

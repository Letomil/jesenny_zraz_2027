import type { Attraction, EventSettings, Stop } from './types';

export interface VariantSummary {
  km: number | null;
  driveMin: number;
  stopMin: number;
  totalMin: number;
  /** vstupné na osobu spolu (€) */
  fee: number;
  /** počet atrakcií (základňa a voľné body sa nerátajú) */
  count: number;
  /** atrakcie bez zadaného času → súčet je neúplný */
  noTime: string[];
  /** atrakcie bez zadaného vstupného */
  noFee: string[];
  cancelled: string[];
  limitMin: number;
  /** o koľko minút je variant nad limitom dňa (0 = zmestí sa) */
  overMin: number;
}

type Limits = Pick<EventSettings, 'avg_speed_kmh' | 'day_limit_hours'>;

/** Súhrn variantu. Každá atrakcia sa ráta raz, aj keby bola v trase dvakrát. */
export function summarize(stops: Stop[], km: number | null, attractions: Attraction[], settings: Limits | null): VariantSummary {
  const speed = Number(settings?.avg_speed_kmh) || 40;
  const limitMin = Math.round((Number(settings?.day_limit_hours) || 7) * 60);
  const byId = new Map(attractions.map((a) => [a.id, a]));
  const noTime: string[] = [];
  const noFee: string[] = [];
  const cancelled: string[] = [];
  const seen = new Set<string>();
  let stopMin = 0;
  let cents = 0;
  for (const s of stops) {
    if (!s.attraction_id || seen.has(s.attraction_id)) continue;
    seen.add(s.attraction_id);
    const a = byId.get(s.attraction_id);
    const name = a?.name ?? s.name;
    if (a?.visit_minutes == null) noTime.push(name);
    else stopMin += Number(a.visit_minutes);
    if (a?.entry_fee == null) noFee.push(name);
    else cents += Math.round(Number(a.entry_fee) * 100);
    if (a?.status === 'zrusene') cancelled.push(name);
  }
  const driveMin = km == null ? 0 : Math.round((Number(km) / speed) * 60);
  const totalMin = driveMin + stopMin;
  return {
    km,
    driveMin,
    stopMin,
    totalMin,
    fee: cents / 100,
    count: seen.size,
    noTime,
    noFee,
    cancelled,
    limitMin,
    overMin: Math.max(0, totalMin - limitMin),
  };
}

type Base = Pick<EventSettings, 'base_lat' | 'base_lng'>;

const baseStop = (b: Base | null, which: 'start' | 'end'): Stop | null =>
  b?.base_lat == null || b.base_lng == null
    ? null
    : { name: 'Základňa', lat: Number(b.base_lat), lng: Number(b.base_lng), attraction_id: null, base: which };

/** Zapne alebo vypne štart / cieľ na základni. Ak bod základne nie je zadaný, nič nepridá. */
export function setBase(stops: Stop[], which: 'start' | 'end', on: boolean, b: Base | null): Stop[] {
  const rest = stops.filter((s) => s.base !== which);
  const p = on ? baseStop(b, which) : null;
  if (!p) return rest;
  return which === 'start' ? [p, ...rest] : [...rest, p];
}

/** Pridá zastávku na koniec, ale pred návrat na základňu. */
export function addStop(stops: Stop[], s: Stop): Stop[] {
  const end = stops.findIndex((x) => x.base === 'end');
  return end < 0 ? [...stops, s] : [...stops.slice(0, end), s, ...stops.slice(end)];
}

/** Posunie zastávku; základňa ostáva na kraji. */
export function moveStop(stops: Stop[], i: number, dir: -1 | 1): Stop[] {
  const j = i + dir;
  if (!stops[i] || !stops[j] || stops[i].base || stops[j].base) return stops;
  const out = [...stops];
  [out[i], out[j]] = [out[j], out[i]];
  return out;
}

/** Zosúladí zastávky s dnešnými bodmi atrakcií a základne. Ak sa nič nezmenilo, vráti pôvodné pole. */
export function refreshStops(stops: Stop[], attractions: Attraction[], b: Base | null): Stop[] {
  let changed = false;
  const out = stops.map((s) => {
    const a = s.attraction_id ? attractions.find((x) => x.id === s.attraction_id) : null;
    const now = s.base ? baseStop(b, s.base) : a?.lat != null && a.lng != null ? { ...s, name: a.name, lat: a.lat, lng: a.lng } : null;
    if (!now || (now.lat === s.lat && now.lng === s.lng && now.name === s.name)) return s;
    changed = true;
    return now;
  });
  return changed ? out : stops;
}

export const samePlaces = (a: Stop[], b: Stop[]) =>
  a.length === b.length && a.every((s, i) => s.lat === b[i].lat && s.lng === b[i].lng);

/** Trasa sa dá počítať, len keď vedie aspoň cez jeden bod mimo základne. */
export const isRoutable = (stops: Stop[]) => stops.length > 1 && stops.some((s) => !s.base);

/** Prvé voľné meno „Variant A“, „Variant B“… */
export function nextName(names: string[]): string {
  for (let i = 0; i < 26; i++) {
    const n = `Variant ${String.fromCharCode(65 + i)}`;
    if (!names.includes(n)) return n;
  }
  return `Variant ${names.length + 1}`;
}

export function copyName(name: string, names: string[]): string {
  const stem = name.replace(/ \(kópia(?: \d+)?\)$/, '');
  let n = `${stem} (kópia)`;
  for (let i = 2; names.includes(n); i++) n = `${stem} (kópia ${i})`;
  return n;
}

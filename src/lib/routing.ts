import { supabase } from './supabase';
import { haversine } from './format';
import type { Stop } from './types';

export interface RouteResult {
  geometry: [number, number][];
  distance_km: number;
  routed: boolean;
  error?: string;
}

export const straightKm = (stops: Stop[]) =>
  stops.slice(1).reduce((sum, s, i) => sum + haversine([stops[i].lat, stops[i].lng], [s.lat, s.lng]), 0);

// Už vypočítané trasy: prehadzovanie zastávok tam a späť nevolá službu znova
const cache = new Map<string, RouteResult>();

/**
 * Vypočíta trasu po cestách (OpenRouteService cez Supabase Edge Function „route“,
 * bez diaľnic). Ak služba nie je dostupná, vráti priamu čiaru medzi bodmi.
 */
export async function computeRoute(stops: Stop[]): Promise<RouteResult> {
  const straight: RouteResult = {
    geometry: stops.map((s) => [s.lat, s.lng]),
    distance_km: straightKm(stops),
    routed: false,
  };
  if (stops.length < 2) return straight;
  const key = JSON.stringify(straight.geometry);
  const known = cache.get(key);
  if (known) return known;
  try {
    const { data, error } = await supabase.functions.invoke('route', {
      body: { coordinates: stops.map((s) => [s.lng, s.lat]) },
    });
    if (error) {
      let detail = error.message;
      try {
        const body = await (error as { context?: Response }).context?.json();
        if (body?.error) detail = body.error;
      } catch {
        /* ignore */
      }
      throw new Error(detail);
    }
    const result: RouteResult = { geometry: data.geometry, distance_km: data.distance_km, routed: true };
    cache.set(key, result);
    return result;
  } catch (e) {
    return { ...straight, error: e instanceof Error ? e.message : String(e) };
  }
}

// Supabase Edge Function „route“: výpočet trasy po cestách cez OpenRouteService.
// Kľúč ORS je uložený ako secret ORS_API_KEY (Edge Functions → Secrets), nie v kóde.
// Volať ju môže len prihlásený organizátor.
import { createClient } from 'npm:@supabase/supabase-js@2';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    // 1) over, že volá organizátor
    const jwt = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
    const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const { data: userData } = await admin.auth.getUser(jwt);
    const email = userData.user?.email?.toLowerCase();
    if (!email) return json({ error: 'Treba sa prihlásiť.' }, 401);
    const { data: org } = await admin.from('organizers').select('email').eq('email', email).maybeSingle();
    if (!org) return json({ error: 'Prístup len pre organizátorov.' }, 403);

    // 2) vstup
    const { coordinates } = await req.json();
    if (!Array.isArray(coordinates) || coordinates.length < 2 || coordinates.length > 50)
      return json({ error: 'Trasa potrebuje 2 až 50 bodov.' }, 400);

    const key = Deno.env.get('ORS_API_KEY');
    if (!key) return json({ error: 'Na serveri chýba ORS_API_KEY.' }, 500);

    // 3) OpenRouteService – auto, bez diaľnic
    const r = await fetch('https://api.heigit.org/openrouteservice/v2/directions/driving-car/geojson', {
      method: 'POST',
      headers: { Authorization: key, 'Content-Type': 'application/json', Accept: 'application/geo+json' },
      body: JSON.stringify({
        coordinates,
        options: { avoid_features: ['highways'] },
        radiuses: coordinates.map(() => 1000),
      }),
    });
    if (!r.ok) return json({ error: `OpenRouteService: ${r.status} ${await r.text()}` }, 502);
    const g = await r.json();
    const f = g.features[0];
    return json({
      geometry: f.geometry.coordinates.map(([lng, lat]: [number, number]) => [lat, lng]),
      distance_km: f.properties.summary.distance / 1000,
      duration_min: f.properties.summary.duration / 60,
    });
  } catch (e) {
    return json({ error: String(e) }, 500);
  }
});

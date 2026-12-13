import { useState } from 'react';
import { useTable } from '../../lib/useTable';
import { useSettings } from '../../lib/useSettings';
import { computeRoute, straightKm } from '../../lib/routing';
import { errMsg } from '../../lib/supabase';
import { fmtDate, fmtDuration, km, STATUS } from '../../lib/format';
import type { Attraction, Day, Route, Stop } from '../../lib/types';
import { ErrorBox, Field, Loading } from '../../components/ui';
import { MapView, type MapLine, type MapMarker } from '../../components/MapView';

const COLORS = ['#c2410c', '#1d4ed8', '#15803d', '#7c3aed', '#be185d', '#0f766e', '#a16207'];

export default function RoutesPage() {
  const routes = useTable<Route>('routes', 'name');
  const days = useTable<Day>('days', 'date');
  const attractions = useTable<Attraction>('attractions', 'name');
  const { settings } = useSettings();
  const [draft, setDraft] = useState<Partial<Route> | null>(null);
  const [addByClick, setAddByClick] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const speed = Number(settings?.avg_speed_kmh || 40);
  const stops = draft?.stops ?? [];
  const set = (patch: Partial<Route>) => setDraft((d) => ({ ...d, ...patch }));
  // Zmena zastávok = trasu treba prepočítať
  const setStops = (s: Stop[]) => set({ stops: s, geometry: null, distance_km: null, routed: false });

  const startNew = () => {
    setDraft({
      name: 'Nová trasa',
      color: COLORS[routes.rows.length % COLORS.length],
      stops: [],
      is_public: true,
      routed: false,
      day_id: days.rows[0]?.id ?? null,
    });
    setMsg(null);
    setErr(null);
  };

  const addAttraction = (a: Attraction) => {
    if (a.lat == null || a.lng == null) return;
    setStops([...stops, { name: a.name, lat: a.lat, lng: a.lng, attraction_id: a.id }]);
  };
  const move = (i: number, dir: -1 | 1) => {
    const s = [...stops];
    const j = i + dir;
    if (j < 0 || j >= s.length) return;
    [s[i], s[j]] = [s[j], s[i]];
    setStops(s);
  };

  const calc = async () => {
    setBusy(true);
    setMsg(null);
    const r = await computeRoute(stops);
    set({ geometry: r.geometry, distance_km: Math.round(r.distance_km * 10) / 10, routed: r.routed });
    setMsg(
      r.routed
        ? `Trasa po cestách (bez diaľnic): ${km(r.distance_km)}`
        : `Výpočet po cestách nie je dostupný (${r.error}). Použitá vzdušná čiara: ${km(r.distance_km)}.`,
    );
    setBusy(false);
  };

  const saveDraft = async () => {
    if (!draft) return;
    setBusy(true);
    setErr(null);
    try {
      const toSave = { ...draft };
      if (toSave.distance_km == null && stops.length > 1) {
        toSave.distance_km = Math.round(straightKm(stops) * 10) / 10;
        toSave.routed = false;
      }
      const saved = await routes.save(toSave);
      setDraft(saved);
      setMsg('Uložené.');
    } catch (e) {
      setErr(errMsg(e));
    }
    setBusy(false);
  };

  const del = async () => {
    if (!draft?.id || !confirm('Naozaj zmazať túto trasu?')) return;
    await routes.remove(draft.id);
    setDraft(null);
  };

  // --- mapa ---
  const color = draft?.color ?? '#c2410c';
  const usedIds = new Set(stops.map((s) => s.attraction_id).filter(Boolean));
  const markers: MapMarker[] = [
    ...attractions.rows
      .filter((a) => a.lat != null && a.lng != null && !usedIds.has(a.id))
      .map((a) => ({
        id: 'a' + a.id,
        lat: a.lat!,
        lng: a.lng!,
        small: true,
        color: STATUS[a.status].color,
        popup: (
          <div>
            <b>{a.name}</b>
            {draft && (
              <>
                <br />
                <button className="link" onClick={() => addAttraction(a)}>
                  + Pridať do trasy
                </button>
              </>
            )}
          </div>
        ),
      })),
    ...stops.map((s, i) => ({ id: 's' + i, lat: s.lat, lng: s.lng, color, label: i + 1, popup: <b>{s.name}</b> })),
  ];
  const lines: MapLine[] = [
    ...routes.rows
      .filter((r) => r.id !== draft?.id && r.geometry?.length)
      .map((r) => ({ id: r.id, positions: r.geometry!, color: r.color ?? '#888', faint: !!draft })),
  ];
  if (draft) {
    if (draft.geometry?.length) lines.push({ id: 'draft', positions: draft.geometry, color });
    else if (stops.length > 1) lines.push({ id: 'draft', positions: stops.map((s) => [s.lat, s.lng]), color, dashed: true });
  }

  const onMapClick = (lat: number, lng: number) => {
    if (!draft || !addByClick) return;
    const name = prompt('Názov bodu (napr. Odbočka, Benzínka):', `Bod ${stops.length + 1}`);
    if (name === null) return;
    setStops([...stops, { name: name || `Bod ${stops.length + 1}`, lat, lng, attraction_id: null }]);
  };

  // --- súhrn po dňoch ---
  const byDay = new Map<string, Route[]>();
  for (const r of routes.rows) {
    const k = r.day_id ?? '';
    byDay.set(k, [...(byDay.get(k) ?? []), r]);
  }
  const dayLabel = (id: string) => {
    const d = days.rows.find((x) => x.id === id);
    return d ? `${fmtDate(d.date)}${d.title ? ' – ' + d.title : ''}` : 'Bez dňa';
  };

  const draftKm = draft?.distance_km ?? (stops.length > 1 ? straightKm(stops) : null);

  return (
    <div>
      <div className="page-head">
        <h1>Trasy a okruhy</h1>
        <button className="primary" onClick={startNew}>
          + Nová trasa
        </button>
      </div>
      <ErrorBox error={routes.error} />
      <div className="split routes">
        <div>
          {draft ? (
            <div className="card">
              <div className="grid">
                <Field def={{ key: 'name', label: 'Názov trasy', full: true }} value={draft.name} onChange={(v) => set({ name: String(v ?? '') })} />
                <Field
                  def={{ key: 'day_id', label: 'Deň', type: 'select', options: days.rows.map((d) => ({ value: d.id, label: fmtDate(d.date) })) }}
                  value={draft.day_id}
                  onChange={(v) => set({ day_id: (v as string) ?? null })}
                />
                <Field def={{ key: 'color', label: 'Farba', type: 'color' }} value={draft.color} onChange={(v) => set({ color: v as string })} />
                <Field
                  def={{ key: 'is_public', label: 'Ukázať účastníkom', type: 'checkbox' }}
                  value={draft.is_public}
                  onChange={(v) => set({ is_public: !!v })}
                />
                <Field def={{ key: 'notes', label: 'Poznámky', type: 'textarea', full: true }} value={draft.notes} onChange={(v) => set({ notes: v as string })} />
              </div>

              <h4>Zastávky</h4>
              {stops.length === 0 && <p className="muted">Pridaj atrakcie zo zoznamu, kliknutím na bod v mape alebo voľný bod do mapy.</p>}
              <ol className="stops">
                {stops.map((s, i) => (
                  <li key={i}>
                    <span className="pin inline" style={{ background: color }}>
                      {i + 1}
                    </span>
                    <span className="grow">{s.name}</span>
                    {i > 0 && <small className="muted">{km(straightKm([stops[i - 1], s]))}*</small>}
                    <button className="icon" onClick={() => move(i, -1)} title="Vyššie">
                      ↑
                    </button>
                    <button className="icon" onClick={() => move(i, 1)} title="Nižšie">
                      ↓
                    </button>
                    <button className="icon" onClick={() => setStops(stops.filter((_, j) => j !== i))} title="Odobrať">
                      ✕
                    </button>
                  </li>
                ))}
              </ol>
              <div className="row">
                <select
                  value=""
                  onChange={(e) => {
                    const a = attractions.rows.find((x) => x.id === e.target.value);
                    if (a) addAttraction(a);
                  }}
                >
                  <option value="">+ Pridať atrakciu…</option>
                  {attractions.rows
                    .filter((a) => a.lat != null && a.status !== 'zrusene')
                    .map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                </select>
                <label className="check">
                  <input type="checkbox" checked={addByClick} onChange={(e) => setAddByClick(e.target.checked)} /> pridávať body kliknutím do mapy
                </label>
              </div>
              {stops.length > 1 && (
                <button className="link" onClick={() => setStops([...stops, stops[0]])}>
                  ↻ Uzavrieť okruh (návrat na štart)
                </button>
              )}

              <div className="route-summary">
                <div>
                  <b>{km(draftKm)}</b>{' '}
                  <span className="muted">
                    {draft.geometry?.length ? (draft.routed ? 'po cestách' : 'vzdušnou čiarou') : 'vzdušnou čiarou (neprepočítané)'}
                  </span>
                </div>
                {draftKm != null && (
                  <div className="muted">
                    jazda cca {fmtDuration((Number(draftKm) / speed) * 60)} pri priemere {speed} km/h (bez zastávok)
                  </div>
                )}
              </div>
              {msg && <p className="muted">{msg}</p>}
              <ErrorBox error={err} />
              <div className="actions">
                {draft.id && (
                  <button className="danger" onClick={del}>
                    Zmazať
                  </button>
                )}
                <span className="spacer" />
                <button onClick={() => setDraft(null)}>Zavrieť</button>
                <button onClick={calc} disabled={busy || stops.length < 2}>
                  Vypočítať po cestách
                </button>
                <button className="primary" onClick={saveDraft} disabled={busy}>
                  Uložiť
                </button>
              </div>
              <small className="muted">* vzdialenosť medzi zastávkami vzdušnou čiarou</small>
            </div>
          ) : routes.loading ? (
            <Loading />
          ) : (
            <div>
              {routes.rows.length === 0 && <p className="muted">Zatiaľ nie je naplánovaná žiadna trasa.</p>}
              {[...byDay.entries()].map(([dayId, list]) => (
                <div key={dayId} className="card">
                  <h3>
                    {dayLabel(dayId)}{' '}
                    <small className="muted">spolu {km(list.reduce((s, r) => s + Number(r.distance_km || 0), 0))}</small>
                  </h3>
                  <ul className="plain">
                    {list.map((r) => (
                      <li key={r.id}>
                        <button className="link" onClick={() => setDraft(r)}>
                          <span className="swatch" style={{ background: r.color ?? '#888' }} /> {r.name}
                        </button>{' '}
                        <span className="muted">
                          {km(r.distance_km)} · {r.stops.length} zastávok
                          {!r.routed && r.distance_km != null && ' · vzdušnou čiarou'}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </div>
        <MapView
          height={600}
          markers={markers}
          lines={lines}
          onMapClick={onMapClick}
          fitKey={draft ? `d-${draft.id ?? 'new'}-${draft.geometry ? 'g' : 's'}` : `all-${routes.rows.length}-${attractions.rows.length}`}
          className={addByClick && draft ? 'crosshair' : ''}
        />
      </div>
    </div>
  );
}

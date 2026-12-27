import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTable } from '../../lib/useTable';
import { useSettings } from '../../lib/useSettings';
import { computeRoute, straightKm } from '../../lib/routing';
import { supabase, errMsg } from '../../lib/supabase';
import { entryFee, fmtDay, fmtDuration, km, money, plural, STATUS } from '../../lib/format';
import {
  addStop, copyName, isRoutable, moveStop, nextName, refreshStops, samePlaces, setBase, summarize, type VariantSummary,
} from '../../lib/variants';
import type { Attraction, Day, Route, Stop } from '../../lib/types';
import { ErrorBox, Field, Loading, UpdatedBy } from '../../components/ui';
import { MapView, type MapLine, type MapMarker } from '../../components/MapView';

const COLORS = ['#c2410c', '#1d4ed8', '#15803d', '#7c3aed', '#be185d', '#0f766e', '#a16207'];
const RECALC_DELAY = 900; // ms po poslednom kliknutí
const BASE_COLOR = '#2a1f17';

/** Rozpracovaný variant. Deň a viditeľnosť sa menia len v porovnaní, nie tu. */
type Draft = Pick<Route, 'name' | 'color' | 'stops' | 'geometry' | 'distance_km' | 'routed' | 'notes'> & { id?: string };

const round1 = (n: number) => Math.round(n * 10) / 10;
const content = (d: Draft) => JSON.stringify([d.name, d.color, d.notes ?? null, d.stops, d.routed]);

function Warnings({ s }: { s: VariantSummary }) {
  return (
    <>
      {s.overMin > 0 && (
        <p className="note bad">
          O <b>{fmtDuration(s.overMin)}</b> nad limitom dňa ({fmtDuration(s.limitMin)}). Treba niečo vyhodiť.
        </p>
      )}
      {s.noTime.length > 0 && (
        <p className="note">
          <b>Čas je neúplný.</b> Chýba čas na mieste: {s.noTime.join(', ')}.
        </p>
      )}
      {s.noFee.length > 0 && <p className="note">Vstupné je neúplné. Chýba: {s.noFee.join(', ')}.</p>}
      {s.cancelled.length > 0 && <p className="note bad">Zrušená atrakcia v trase: {s.cancelled.join(', ')}.</p>}
    </>
  );
}

export default function RoutesPage() {
  const routes = useTable<Route>('routes', 'name');
  const days = useTable<Day>('days', 'date');
  const attractions = useTable<Attraction>('attractions', 'name');
  const { settings, loading: settingsLoading } = useSettings();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [savedContent, setSavedContent] = useState('');
  const [addByClick, setAddByClick] = useState(false);
  const [q, setQ] = useState('');
  const [hover, setHover] = useState<string | null>(null);
  const [routeError, setRouteError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const hasBase = settings?.base_lat != null && settings.base_lng != null;
  const stops = draft?.stops ?? [];
  const names = routes.rows.map((r) => r.name);
  const nextColor = COLORS[routes.rows.length % COLORS.length];
  const dirty = !!draft && content(draft) !== savedContent;

  const set = (patch: Partial<Draft>) => {
    setMsg(null);
    setDraft((d) => (d ? { ...d, ...patch } : d));
  };
  // Zmena zastávok = trasu treba prepočítať (spraví to efekt nižšie)
  const setStops = (next: Stop[]) => next !== stops && set({ stops: next, geometry: null, distance_km: null, routed: false });

  // --- automatický prepočet trasy, s oneskorením po poslednej zmene ---
  const needsRoute = !!draft && !draft.geometry && isRoutable(stops);
  const placesKey = JSON.stringify(stops.map((s) => [s.lat, s.lng]));
  useEffect(() => {
    if (!needsRoute) return;
    let stale = false;
    const timer = setTimeout(async () => {
      const r = await computeRoute(stops);
      if (stale) return;
      setRouteError(r.error ?? null);
      setDraft((d) => d && { ...d, geometry: r.geometry, distance_km: round1(r.distance_km), routed: r.routed });
    }, RECALC_DELAY);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [needsRoute, placesKey, draft?.id]);

  const open = (d: Draft, saved: string) => {
    setDraft(d);
    setSavedContent(saved);
    setMsg(null);
    setErr(null);
    setRouteError(null);
    setAddByClick(false);
    setQ('');
  };

  const startNew = () => {
    const d: Draft = {
      name: nextName(names),
      color: nextColor,
      stops: setBase(setBase([], 'start', true, settings), 'end', true, settings),
      geometry: null,
      distance_km: null,
      routed: false,
      notes: null,
    };
    open(d, content(d));
  };

  const openSaved = (r: Route) => {
    const { id, name, color, notes, geometry, distance_km, routed } = r;
    const d: Draft = { id, name, color, notes, geometry, distance_km, routed, stops: r.stops };
    const now = refreshStops(r.stops, attractions.rows, settings);
    // Posunutý bod alebo len vzdušná čiara: skúsiť vypočítať znova
    const recalc = !routed || !samePlaces(now, r.stops);
    open({ ...d, stops: now, ...(recalc ? { geometry: null, distance_km: null, routed: false } : {}) }, content(d));
  };

  const close = () => {
    if (dirty && !confirm('Variant má neuložené zmeny. Zahodiť ich?')) return;
    setDraft(null);
    setErr(null);
  };

  const toggleAttraction = (a: Attraction) => {
    if (a.lat == null || a.lng == null) return;
    if (stops.some((s) => s.attraction_id === a.id)) setStops(stops.filter((s) => s.attraction_id !== a.id));
    else setStops(addStop(stops, { name: a.name, lat: a.lat, lng: a.lng, attraction_id: a.id }));
  };

  const saveDraft = async () => {
    if (!draft) return;
    setBusy(true);
    setErr(null);
    try {
      let d = draft;
      if (!d.geometry && isRoutable(d.stops)) {
        const r = await computeRoute(d.stops);
        setRouteError(r.error ?? null);
        d = { ...d, geometry: r.geometry, distance_km: round1(r.distance_km), routed: r.routed };
      }
      d = { ...d, name: d.name.trim() || nextName(names) };
      const saved = await routes.save(d);
      d = { ...d, id: saved.id };
      // zmeny naklikané počas ukladania neprepísať
      setDraft((now) => (now === draft ? d : now && { ...now, id: saved.id }));
      setSavedContent(content(d));
      setMsg('Uložené.');
    } catch (e) {
      setErr(errMsg(e));
    }
    setBusy(false);
  };

  const act = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setErr(null);
    try {
      await fn();
    } catch (e) {
      setErr(errMsg(e));
    }
    setBusy(false);
  };

  const del = () => {
    if (!draft?.id || !confirm('Naozaj zmazať tento variant? Nejde to vrátiť.')) return;
    act(async () => {
      await routes.remove(draft.id!);
      setDraft(null);
    });
  };

  const copy = (r: Route) =>
    act(async () => {
      const { stops, geometry, distance_km, routed, notes } = r;
      openSaved(await routes.save({ name: copyName(r.name, names), color: nextColor, stops, geometry, distance_km, routed, notes }));
      setMsg('Kópia je uložená, môžeš ju upravovať.');
    });

  const selectFor = (r: Route, dayId: string | null) => {
    const winner = dayId && routes.rows.find((x) => x.selected && x.day_id === dayId && x.id !== r.id);
    if (winner && !confirm(`Na tento deň je vybraný „${winner.name}“. Nahradiť ho variantom „${r.name}“?`)) return;
    act(async () => {
      const { error } = await supabase.rpc('select_route', { p_route: r.id, p_day: dayId });
      if (error) throw error;
      await routes.reload();
    });
  };

  // --- mapa ---
  const color = draft?.color ?? COLORS[0];
  const order = new Map<Stop, number>();
  for (const s of stops) if (!s.base) order.set(s, order.size + 1);
  const usedIds = new Set(stops.map((s) => s.attraction_id).filter(Boolean));
  const markers: MapMarker[] = attractions.rows
    .filter((a) => a.lat != null && a.lng != null && !usedIds.has(a.id) && a.status !== 'zrusene')
    .map((a) => ({
      id: (draft ? 'd' : 'a') + a.id,
      lat: a.lat!,
      lng: a.lng!,
      small: true,
      color: STATUS[a.status].color,
      tooltip: draft ? `+ ${a.name}` : a.name,
      onClick: draft ? () => toggleAttraction(a) : undefined,
      popup: draft ? undefined : <b>{a.name}</b>,
    }));
  if (hasBase)
    markers.push({ id: 'base', lat: settings!.base_lat!, lng: settings!.base_lng!, color: BASE_COLOR, label: '⌂', symbol: true, popup: <b>Základňa zrazu</b> });
  for (const [s, n] of order)
    markers.push({
      id: `s${n}-${s.name}`,
      lat: s.lat,
      lng: s.lng,
      color,
      label: n,
      popup: (
        <div>
          <b>{s.name}</b>
          <br />
          <button className="link" onClick={() => setStops(stops.filter((x) => x !== s))}>
            Odobrať z trasy
          </button>
        </div>
      ),
    });
  const lines: MapLine[] = draft
    ? isRoutable(stops)
      ? [{ id: 'draft', positions: draft.geometry ?? stops.map((s) => [s.lat, s.lng]), color, dashed: !draft.routed }]
      : []
    : routes.rows
        .filter((r) => r.geometry?.length)
        .map((r) => ({ id: r.id, positions: r.geometry!, color: r.color ?? '#888', dashed: !r.routed, faint: !!hover && hover !== r.id }));

  const onMapClick = (lat: number, lng: number) => {
    if (!draft || !addByClick) return;
    const name = prompt('Názov bodu (napr. Odbočka, Benzínka):', `Bod ${order.size + 1}`);
    if (name === null) return;
    setStops(addStop(stops, { name: name || `Bod ${order.size + 1}`, lat, lng, attraction_id: null }));
  };

  const loading = routes.loading || attractions.loading || days.loading || settingsLoading;
  const baseWarning = !settingsLoading && settings && !hasBase && (
    <p className="note bad">
      Základňa zrazu nemá bod na mape, preto varianty nemajú štart ani cieľ a kilometre sú neúplné.{' '}
      <Link to="/org/nastavenia">Zadať v Nastaveniach</Link>
    </p>
  );
  const saveButton = (
    <button className="primary" onClick={saveDraft} disabled={busy}>
      {busy ? 'Ukladám…' : 'Uložiť'}
    </button>
  );
  const head = (
    <>
      <div className="page-head">
        <h1>Varianty okruhov</h1>
        {draft ? (
          <div className="row">
            <button onClick={close}>← Porovnanie</button>
            {saveButton}
          </div>
        ) : (
          <button className="primary" onClick={startNew} disabled={loading}>
            + Nový variant
          </button>
        )}
      </div>
      <ErrorBox error={routes.error || attractions.error || days.error || (draft ? null : err)} />
      {baseWarning}
    </>
  );
  if (loading)
    return (
      <div>
        {head}
        <Loading />
      </div>
    );

  // ------------------------------------------------------------------
  // Porovnanie variantov
  // ------------------------------------------------------------------
  if (!draft) {
    const dayDate = (r: Route) => (r.selected ? days.rows.find((d) => d.id === r.day_id)?.date ?? '' : '9999');
    const list = [...routes.rows].sort((a, b) => dayDate(a).localeCompare(dayDate(b)) || a.name.localeCompare(b.name, 'sk'));
    return (
      <div>
        {head}
        {days.rows.length === 0 && routes.rows.length > 0 && (
          <p className="note">
            Víťaza na deň vyberieš, keď budú v <Link to="/org/harmonogram">Harmonograme</Link> pridané dni zrazu.
          </p>
        )}
        {list.length === 0 ? (
          <p className="muted">Zatiaľ tu nie je žiadny variant. Začni tlačidlom „Nový variant“ a naklikaj atrakcie.</p>
        ) : (
          <div className="table-wrap">
            <table className="compare">
              <thead>
                <tr>
                  <th>Variant</th>
                  <th>Km</th>
                  <th>Jazda</th>
                  <th>Zastávky</th>
                  <th>Celkom</th>
                  <th>Vstupné</th>
                  <th>Počet zastávok</th>
                  <th>Vybraný na deň</th>
                </tr>
              </thead>
              <tbody>
                {list.map((r) => {
                  const s = summarize(r.stops, r.distance_km, attractions.rows, settings);
                  const moved = !samePlaces(refreshStops(r.stops, attractions.rows, settings), r.stops);
                  const noBase = !r.stops.some((x) => x.base === 'start') || !r.stops.some((x) => x.base === 'end');
                  return (
                    <tr key={r.id} className={r.selected ? 'winner' : ''} onMouseEnter={() => setHover(r.id)} onMouseLeave={() => setHover(null)}>
                      <td className="v-name">
                        <button className="link" onClick={() => openSaved(r)}>
                          <span className="swatch" style={{ background: r.color ?? '#888' }} /> <b>{r.name}</b>
                        </button>
                        <button className="link small v-copy" onClick={() => copy(r)} disabled={busy}>
                          kopírovať
                        </button>
                        <div className="small">{r.stops.filter((x) => !x.base).map((x) => x.name).join(' → ') || 'bez zastávok'}</div>
                        {s.noTime.length > 0 && <div className="small error-text">chýba čas: {s.noTime.join(', ')}</div>}
                        {s.noFee.length > 0 && <div className="small muted">chýba vstupné: {s.noFee.join(', ')}</div>}
                        {s.cancelled.length > 0 && <div className="small error-text">zrušená atrakcia: {s.cancelled.join(', ')}</div>}
                        {noBase && <div className="small muted">nezačína alebo nekončí na základni</div>}
                        {moved && <div className="small error-text">bod na mape sa zmenil, otvor variant a ulož ho</div>}
                        <UpdatedBy by={r.updated_by} at={r.updated_at} />
                      </td>
                      <td className="num" data-label="Km">
                        {km(r.distance_km)}
                        {r.distance_km != null && !r.routed && <small className="muted">vzdušnou čiarou</small>}
                      </td>
                      <td className="num" data-label="Jazda">
                        {r.distance_km == null ? '—' : fmtDuration(s.driveMin)}
                      </td>
                      <td className="num" data-label="Zastávky">
                        {fmtDuration(s.stopMin)}
                      </td>
                      <td className={'num total' + (s.overMin ? ' over' : '')} data-label="Celkom">
                        {s.noTime.length > 0 && <small>najmenej</small>}
                        <b>{fmtDuration(s.totalMin)}</b>
                        {s.overMin > 0 && <small>o {fmtDuration(s.overMin)} nad limitom</small>}
                      </td>
                      <td className="num" data-label="Vstupné">
                        {s.noFee.length > 0 && <small className="muted">najmenej</small>}
                        {money(s.fee)}
                      </td>
                      <td className="num" data-label="Počet zastávok">
                        {s.count}
                      </td>
                      <td className="v-day" data-label="Vybraný na deň">
                        <select
                          aria-label={`Vybrať ${r.name} na deň`}
                          value={r.selected ? r.day_id ?? '' : ''}
                          disabled={busy || days.rows.length === 0}
                          onChange={(e) => selectFor(r, e.target.value || null)}
                        >
                          <option value="">nevybraný</option>
                          {days.rows.map((d) => (
                            <option key={d.id} value={d.id}>
                              {fmtDay(d.date)}
                            </option>
                          ))}
                        </select>
                        {r.selected && (
                          <label className="check small">
                            <input
                              type="checkbox"
                              checked={r.is_public}
                              disabled={busy}
                              onChange={(e) => act(() => routes.save({ id: r.id, is_public: e.target.checked }))}
                            />{' '}
                            ukázať účastníkom
                          </label>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <p className="muted small">
          Jazda sa ráta pri priemere {settings?.avg_speed_kmh ?? 40} km/h, limit dňa je {fmtDuration((Number(settings?.day_limit_hours) || 7) * 60)}.
          Oboje sa mení v <Link to="/org/nastavenia">Nastaveniach</Link>. Účastníci vidia len vybraný okruh, ktorý im niekto ukáže.
        </p>
        <MapView height={480} markers={markers} lines={lines} fitKey={`all-${routes.rows.length}-${markers.length}`} />
      </div>
    );
  }

  // ------------------------------------------------------------------
  // Úprava jedného variantu
  // ------------------------------------------------------------------
  const draftKm = isRoutable(stops) ? draft.distance_km ?? round1(straightKm(stops)) : null;
  const s = summarize(stops, draftKm, attractions.rows, settings);
  const stored = routes.rows.find((r) => r.id === draft.id);
  const storedDay = stored?.selected && days.rows.find((d) => d.id === stored.day_id);
  const pickable = attractions.rows.filter(
    (a) => (a.status !== 'zrusene' || usedIds.has(a.id)) && a.name.toLowerCase().includes(q.trim().toLowerCase()),
  );

  return (
    <div>
      {head}
      {storedDay && (
        <p className="note">
          Tento variant je vybraný na deň <b>{fmtDay(storedDay.date)}</b>
          {stored.is_public ? ' a účastníci ho vidia. Uložené zmeny uvidia hneď.' : ', účastníkom sa zatiaľ neukazuje.'}
        </p>
      )}
      <div className="split variant">
        <div className="variant-side">
          <div className="variant-summary">
            <div className="v-stats">
              <div className={'v-total' + (s.overMin ? ' over' : s.noTime.length ? ' partial' : '')}>
                <span>{s.noTime.length ? 'Celkom najmenej' : 'Celkom'}</span>
                <b>{fmtDuration(s.totalMin)}</b>
              </div>
              <div>
                <span>Trasa</span>
                <b>{km(draftKm)}</b>
              </div>
              <div>
                <span>Jazda</span>
                <b>{draftKm == null ? '—' : fmtDuration(s.driveMin)}</b>
              </div>
              <div>
                <span>Zastávky</span>
                <b>{fmtDuration(s.stopMin)}</b>
              </div>
              <div>
                <span>Vstupné / os.</span>
                <b>{money(s.fee)}</b>
              </div>
            </div>
            <Warnings s={s} />
          </div>
          {draftKm != null && (
            <p className="small route-state">
              {!draft.geometry ? (
                <span className="muted">Počítam trasu… zatiaľ vzdušnou čiarou.</span>
              ) : draft.routed ? (
                <span className="muted">Kilometre po cestách, bez diaľnic.</span>
              ) : (
                <>
                  <b className="error-text">Vzdušnou čiarou.</b> Výpočet po cestách teraz nie je dostupný, v skutočnosti bude trasa dlhšia.{' '}
                  <button className="link" onClick={() => set({ geometry: null, distance_km: null })} title={routeError ?? undefined}>
                    Skúsiť znova
                  </button>
                </>
              )}
            </p>
          )}
          <MapView
            height={520}
            markers={markers}
            lines={lines}
            onMapClick={onMapClick}
            fitKey={`d-${draft.id ?? 'new'}`}
            className={addByClick ? 'crosshair' : ''}
          />
        </div>

        <div className="card variant-edit">
          <div className="grid name-color">
            <Field def={{ key: 'name', label: 'Názov variantu' }} value={draft.name} onChange={(v) => set({ name: String(v ?? '') })} />
            <Field def={{ key: 'color', label: 'Farba', type: 'color' }} value={draft.color} onChange={(v) => set({ color: v as string })} />
          </div>

          <h4>Atrakcie: klikni a pridaj</h4>
          {attractions.rows.length > 8 && <input placeholder="Hľadať atrakciu…" value={q} onChange={(e) => setQ(e.target.value)} />}
          <ul className="picks">
            {pickable.map((a) => {
              const st = stops.find((x) => x.attraction_id === a.id);
              const noPlace = a.lat == null || a.lng == null;
              return (
                <li key={a.id}>
                  <button className={st ? 'on' : ''} aria-pressed={!!st} disabled={noPlace && !st} onClick={() => toggleAttraction(a)}>
                    <span className="pin inline" style={st ? { background: color } : undefined}>
                      {st ? order.get(st) : <i>+</i>}
                    </span>
                    <span className="grow">{a.name}</span>
                    <small>
                      {noPlace ? (
                        'bez bodu na mape'
                      ) : (
                        <>
                          {a.visit_minutes == null ? <span className="error-text">chýba čas</span> : fmtDuration(a.visit_minutes)}
                          {a.entry_fee != null && ` · ${entryFee(a.entry_fee)}`}
                        </>
                      )}
                    </small>
                  </button>
                </li>
              );
            })}
            {pickable.length === 0 && (
              <li className="muted">
                {q ? 'Nič sa nenašlo.' : <>Najprv pridaj <Link to="/org/atrakcie">atrakcie</Link>.</>}
              </li>
            )}
          </ul>

          <h4>Poradie: {plural(s.count, 'zastávka', 'zastávky', 'zastávok')}</h4>
          <label className="check">
            <input
              type="checkbox"
              checked={stops.some((x) => x.base === 'start')}
              disabled={!hasBase}
              onChange={(e) => setStops(setBase(stops, 'start', e.target.checked, settings))}
            />{' '}
            štart na základni
          </label>
          <ol className="stops">
            {stops.map(
              (st, i) =>
                !st.base && (
                  <li key={i}>
                    <span className="pin inline" style={{ background: color }}>
                      {order.get(st)}
                    </span>
                    <span className="grow">
                      {st.name}
                      {!st.attraction_id && <small className="muted"> · len prejazd</small>}
                    </span>
                    <button className="icon" onClick={() => setStops(moveStop(stops, i, -1))} disabled={!stops[i - 1] || !!stops[i - 1].base} aria-label={`${st.name} vyššie`}>
                      ↑
                    </button>
                    <button className="icon" onClick={() => setStops(moveStop(stops, i, 1))} disabled={!stops[i + 1] || !!stops[i + 1].base} aria-label={`${st.name} nižšie`}>
                      ↓
                    </button>
                    <button className="icon" onClick={() => setStops(stops.filter((_, j) => j !== i))} aria-label={`Odobrať ${st.name}`}>
                      ✕
                    </button>
                  </li>
                ),
            )}
          </ol>
          <label className="check">
            <input
              type="checkbox"
              checked={stops.some((x) => x.base === 'end')}
              disabled={!hasBase}
              onChange={(e) => setStops(setBase(stops, 'end', e.target.checked, settings))}
            />{' '}
            cieľ na základni
          </label>
          <label className="check">
            <input type="checkbox" checked={addByClick} onChange={(e) => setAddByClick(e.target.checked)} /> pridávať voľné body kliknutím do mapy
          </label>

          <h4>Poznámky</h4>
          <Field def={{ key: 'notes', label: 'Pre organizátorov', type: 'textarea' }} value={draft.notes} onChange={(v) => set({ notes: v as string | null })} />

          <ErrorBox error={err} />
          <div className="actions">
            {draft.id && (
              <button className="danger" onClick={del} disabled={busy}>
                Zmazať
              </button>
            )}
            <span className="spacer" />
            {msg && !dirty ? <span className="ok-text">{msg}</span> : dirty && <span className="muted small">neuložené zmeny</span>}
            {saveButton}
          </div>
        </div>
      </div>
    </div>
  );
}

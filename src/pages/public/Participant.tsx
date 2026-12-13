import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { fmtDate, fmtTime, km, mapsLink, money } from '../../lib/format';
import type { Stop } from '../../lib/types';
import { MapView, type MapLine, type MapMarker } from '../../components/MapView';
import { ManetLogo, MountainBadge } from '../../components/Brand';

interface View {
  participant: {
    first_name: string;
    last_name: string;
    persons: number;
    companions: string | null;
    arrival_date: string | null;
    departure_date: string | null;
    tshirt_sizes: string | null;
    meals: string | null;
    bag_given: boolean;
    status: string;
    fee: number;
    paid_amount: number;
  };
  room: { room: string; accommodation: string; address: string | null; lat: number | null; lng: number | null } | null;
  event: { name: string; club_name: string | null; date_from: string | null; date_to: string | null; place: string | null; contact: string | null; iban: string | null; payment_note: string | null };
  days: {
    id: string;
    date: string;
    title: string | null;
    items: { start_time: string | null; end_time: string | null; title: string; description: string | null; place: string | null; lat: number | null; lng: number | null; route_id: string | null }[];
  }[];
  routes: { id: string; name: string; day_id: string | null; color: string | null; geometry: [number, number][] | null; distance_km: number | null; stops: Stop[] }[];
}

export default function Participant() {
  const { token } = useParams();
  const [view, setView] = useState<View | null>(null);
  const [state, setState] = useState<'loading' | 'ok' | 'invalid'>('loading');

  useEffect(() => {
    supabase.rpc('participant_view', { p_token: token }).then(({ data, error }) => {
      if (error || !data) setState('invalid');
      else {
        setView(data as View);
        setState('ok');
      }
    });
  }, [token]);

  if (state === 'loading') return <div className="center-page muted">Načítavam…</div>;
  if (state === 'invalid' || !view)
    return (
      <div className="center-page">
        <div className="card narrow">
          <h1>Tento odkaz nefunguje</h1>
          <p>Skontroluj, či si naskenoval správny QR kód, alebo kontaktuj organizátorov.</p>
        </div>
      </div>
    );

  const { participant: p, room, event, days, routes } = view;
  const toPay = Number(p.fee) - Number(p.paid_amount);
  const routeById = (id: string | null) => routes.find((r) => r.id === id);

  const lines: MapLine[] = routes
    .filter((r) => r.geometry?.length)
    .map((r) => ({ id: r.id, positions: r.geometry!, color: r.color ?? '#c2410c' }));
  const markers: MapMarker[] = [];
  if (room?.lat != null && room.lng != null)
    markers.push({ id: 'room', lat: room.lat, lng: room.lng, color: '#7c3aed', label: '🛏', popup: <b>{room.accommodation}</b> });
  const seen = new Set<string>();
  for (const d of days)
    for (const i of d.items)
      if (i.lat != null && i.lng != null && i.place && !seen.has(i.place)) {
        seen.add(i.place);
        markers.push({ id: 'p' + markers.length, lat: i.lat, lng: i.lng, small: true, color: '#c2410c', popup: <b>{i.place}</b> });
      }

  return (
    <div className="public participant">
      <header className="poster small">
        <div className="poster-inner">
          <ManetLogo size={56} color="var(--red)" className="poster-logo" />
          <div className="poster-head">
            <MountainBadge title={`Ahoj ${p.first_name}!`} sub={event.name} />
            {event.date_from && (
              <ul className="poster-facts">
                <li>
                  {fmtDate(event.date_from)}
                  {event.place && ` · ${event.place}`}
                </li>
              </ul>
            )}
          </div>
        </div>
      </header>
      <main className="public-main">
        <div className="info-cards">
          <section className="card">
            <h3>🛏 Ubytovanie</h3>
            {room ? (
              <>
                <p>
                  Bývaš v <b>{room.accommodation}</b>, izba <b>{room.room}</b>.
                </p>
                {room.address && <p className="muted small">{room.address}</p>}
                {room.lat != null && room.lng != null && (
                  <a className="button" href={mapsLink(room.lat, room.lng)} target="_blank" rel="noreferrer">
                    Navigovať
                  </a>
                )}
              </>
            ) : (
              <p>Izbu ti ešte prideľujeme.</p>
            )}
          </section>
          <section className="card">
            <h3>🎁 Darčeková taška</h3>
            <p>{p.bag_given ? 'Tašku si už prevzal/a. ✓' : 'Taška ťa čaká pri registrácii.'}</p>
            {p.tshirt_sizes && <p className="muted small">Tričká: {p.tshirt_sizes}</p>}
          </section>
          <section className="card">
            <h3>💶 Platba</h3>
            {toPay <= 0 ? (
              <p>Zaplatené, ďakujeme. ✓</p>
            ) : (
              <>
                <p>
                  Zostáva doplatiť <b>{money(toPay)}</b>.
                </p>
                {event.iban && (
                  <p className="small">
                    IBAN: <code>{event.iban}</code>
                  </p>
                )}
                {event.payment_note && <p className="small muted pre">{event.payment_note}</p>}
              </>
            )}
          </section>
        </div>

        <section className="card">
          <h2>Program</h2>
          {days.length === 0 && <p className="muted">Program pripravujeme.</p>}
          {days.map((d) => (
            <div key={d.id} className="p-day">
              <h3>
                {fmtDate(d.date)}
                {d.title && <span className="muted"> · {d.title}</span>}
              </h3>
              <ul className="timeline">
                {d.items.map((i, idx) => {
                  const r = routeById(i.route_id);
                  return (
                    <li key={idx}>
                      <span className="time">{fmtTime(i.start_time)}</span>
                      <div>
                        <b>{i.title}</b>
                        {i.place && (
                          <div className="small">
                            📍 {i.place}
                            {i.lat != null && i.lng != null && (
                              <>
                                {' · '}
                                <a href={mapsLink(i.lat, i.lng)} target="_blank" rel="noreferrer">
                                  navigovať
                                </a>
                              </>
                            )}
                          </div>
                        )}
                        {r && (
                          <div className="small">
                            <span className="swatch" style={{ background: r.color ?? '#c2410c' }} /> {r.name} · {km(r.distance_km)}
                          </div>
                        )}
                        {i.description && <div className="muted small pre">{i.description}</div>}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </section>

        {(lines.length > 0 || markers.length > 0) && (
          <section className="card">
            <h2>Mapa trás</h2>
            <MapView height={420} lines={lines} markers={markers} />
            <ul className="plain small">
              {routes.map((r) => (
                <li key={r.id}>
                  <span className="swatch" style={{ background: r.color ?? '#c2410c' }} /> {r.name} · {km(r.distance_km)}
                </li>
              ))}
            </ul>
          </section>
        )}

        {event.contact && (
          <section className="card">
            <h2>Keď sa niečo deje</h2>
            <p className="pre">{event.contact}</p>
          </section>
        )}
      </main>
    </div>
  );
}

import { useEffect, useState, type ReactNode, type KeyboardEvent } from 'react';
import { MapContainer, TileLayer, Marker, Polyline, Popup, Tooltip, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

export const PIESTANY: [number, number] = [48.5918, 17.827];

export interface MapMarker {
  id: string;
  lat: number;
  lng: number;
  color?: string;
  label?: string | number;
  small?: boolean;
  /** väčší znak v bode (napr. ⌂ namiesto čísla) */
  symbol?: boolean;
  popup?: ReactNode;
  tooltip?: string;
  onClick?: () => void;
}

export interface MapLine {
  id: string;
  positions: [number, number][];
  color?: string;
  dashed?: boolean;
  faint?: boolean;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function pinIcon(color = '#c2410c', label: string | number = '', small = false, symbol = false) {
  const size = small ? 16 : 26;
  return L.divIcon({
    className: 'pin-wrap',
    html: `<div class="pin${small ? ' small' : ''}${symbol ? ' symbol' : ''}" style="background:${esc(color)}">${esc(String(label))}</div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
  });
}

function Fit({ points, fitKey }: { points: [number, number][]; fitKey: string }) {
  const map = useMap();
  useEffect(() => {
    if (points.length === 1) map.setView(points[0], 13);
    else if (points.length > 1) map.fitBounds(L.latLngBounds(points), { padding: [30, 30], maxZoom: 14 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitKey]);
  return null;
}

function ClickHandler({ onClick }: { onClick: (lat: number, lng: number) => void }) {
  useMapEvents({ click: (e) => onClick(e.latlng.lat, e.latlng.lng) });
  return null;
}

export function MapView({
  markers = [],
  lines = [],
  onMapClick,
  height = 420,
  fitKey,
  className,
}: {
  markers?: MapMarker[];
  lines?: MapLine[];
  onMapClick?: (lat: number, lng: number) => void;
  height?: number | string;
  fitKey?: string;
  className?: string;
}) {
  const points: [number, number][] = [
    ...markers.map((m) => [m.lat, m.lng] as [number, number]),
    ...lines.filter((l) => !l.faint).flatMap((l) => l.positions),
  ];
  return (
    <MapContainer center={PIESTANY} zoom={11} style={{ height }} className={'map ' + (className ?? '')} scrollWheelZoom>
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {lines.map((l) => (
        <Polyline
          key={l.id}
          positions={l.positions}
          pathOptions={{
            color: l.color ?? '#c2410c',
            weight: l.faint ? 3 : 5,
            opacity: l.faint ? 0.35 : 0.85,
            dashArray: l.dashed ? '8 8' : undefined,
          }}
        />
      ))}
      {markers.map((m) => (
        <Marker
          key={m.id}
          position={[m.lat, m.lng]}
          icon={pinIcon(m.color, m.label, m.small, m.symbol)}
          eventHandlers={m.onClick ? { click: m.onClick } : undefined}
        >
          {m.popup && <Popup>{m.popup}</Popup>}
          {m.tooltip && <Tooltip direction="top">{m.tooltip}</Tooltip>}
        </Marker>
      ))}
      {onMapClick && <ClickHandler onClick={onMapClick} />}
      <Fit points={points} fitKey={fitKey ?? String(points.length)} />
    </MapContainer>
  );
}

interface NominatimHit {
  display_name: string;
  lat: string;
  lon: string;
}

/** Vyhľadanie adresy (OpenStreetMap Nominatim) + výber bodu kliknutím do mapy. */
export function LocationPicker({
  lat,
  lng,
  onChange,
}: {
  lat: number | null | undefined;
  lng: number | null | undefined;
  onChange: (lat: number, lng: number, address?: string) => void;
}) {
  const [q, setQ] = useState('');
  const [hits, setHits] = useState<NominatimHit[]>([]);
  const [busy, setBusy] = useState(false);
  const [fit, setFit] = useState(0);
  const [msg, setMsg] = useState<string | null>(null);

  const search = async () => {
    if (!q.trim()) return;
    setBusy(true);
    setMsg(null);
    try {
      const r = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=6&countrycodes=sk,cz,at,hu&accept-language=sk&q=${encodeURIComponent(q)}`,
      );
      const data = (await r.json()) as NominatimHit[];
      setHits(data);
      if (!data.length) setMsg('Nič som nenašiel, skús iný výraz alebo klikni priamo do mapy.');
    } catch {
      setMsg('Vyhľadávanie nefunguje, klikni priamo do mapy.');
    }
    setBusy(false);
  };
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      search();
    }
  };
  const has = lat != null && lng != null;

  return (
    <div className="picker">
      <div className="row">
        <input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={onKey} placeholder="Hľadať miesto alebo adresu…" />
        <button type="button" onClick={search} disabled={busy}>
          {busy ? 'Hľadám…' : 'Hľadať'}
        </button>
      </div>
      {msg && <p className="muted">{msg}</p>}
      {hits.length > 0 && (
        <ul className="hits">
          {hits.map((h, i) => (
            <li key={i}>
              <button
                type="button"
                className="link"
                onClick={() => {
                  onChange(Number(h.lat), Number(h.lon), h.display_name);
                  setHits([]);
                  setFit((f) => f + 1);
                }}
              >
                {h.display_name}
              </button>
            </li>
          ))}
        </ul>
      )}
      <MapView
        height={260}
        markers={has ? [{ id: 'p', lat: lat!, lng: lng! }] : []}
        onMapClick={(a, b) => onChange(a, b)}
        fitKey={`fit-${fit}`}
      />
      <small className="muted">
        {has ? `Bod: ${lat!.toFixed(5)}, ${lng!.toFixed(5)} · ` : 'Bod zatiaľ nie je zadaný · '}
        kliknutím do mapy ho presne umiestniš.
      </small>
    </div>
  );
}

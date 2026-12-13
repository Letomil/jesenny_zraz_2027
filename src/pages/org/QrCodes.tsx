import { useState } from 'react';
import { useTable } from '../../lib/useTable';
import { participantUrl } from '../../lib/supabase';
import { fullName } from '../../lib/format';
import type { Accommodation, Registration, Room } from '../../lib/types';
import { ErrorBox, Loading } from '../../components/ui';
import { QrImage } from '../../components/QrImage';

export default function QrCodes() {
  const regs = useTable<Registration>('registrations', 'last_name');
  const rooms = useTable<Room>('rooms', 'name');
  const accs = useTable<Accommodation>('accommodations', 'name');
  const [q, setQ] = useState('');

  const list = regs.rows.filter(
    (r) => r.status !== 'zrusena' && (!q || fullName(r).toLowerCase().includes(q.toLowerCase())),
  );
  const roomLabel = (id: string | null) => {
    const r = rooms.rows.find((x) => x.id === id);
    const a = r && accs.rows.find((x) => x.id === r.accommodation_id);
    return r ? `${a?.name ?? ''}, izba ${r.name}` : '';
  };

  return (
    <div>
      <div className="page-head no-print">
        <h1>QR kódy pre účastníkov</h1>
        <button className="primary" onClick={() => window.print()}>
          Tlačiť
        </button>
      </div>
      <p className="muted no-print">
        Každý účastník má vlastný QR kód. Po naskenovaní sa mu otvorí jeho stránka s izbou, programom a trasami. Kódy môžeš
        vytlačiť a vložiť do darčekovej tašky, alebo poslať odkaz e-mailom.
      </p>
      <div className="toolbar no-print">
        <input placeholder="Hľadať meno…" value={q} onChange={(e) => setQ(e.target.value)} />
        <span className="muted">{list.length} účastníkov</span>
      </div>
      <ErrorBox error={regs.error} />
      {regs.loading ? (
        <Loading />
      ) : (
        <div className="qr-grid">
          {list.map((r) => (
            <div key={r.id} className="qr-card">
              <QrImage text={participantUrl(r.token)} size={150} />
              <div className="qr-name">{fullName(r)}</div>
              <div className="small muted">{roomLabel(r.room_id)}</div>
              <button className="link no-print" onClick={() => navigator.clipboard.writeText(participantUrl(r.token))}>
                Kopírovať odkaz
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

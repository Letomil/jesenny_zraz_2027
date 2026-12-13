import { useState } from 'react';
import { useTable } from '../../lib/useTable';
import { errMsg } from '../../lib/supabase';
import { fullName, money, STATUS, toOptions } from '../../lib/format';
import type { Accommodation as Acc, Registration, Room } from '../../lib/types';
import { Badge, EditModal, ErrorBox, Loading, Stat, type FieldDef } from '../../components/ui';
import { LocationPicker } from '../../components/MapView';

export default function Accommodation() {
  const accs = useTable<Acc>('accommodations', 'name');
  const rooms = useTable<Room>('rooms', 'name');
  const regs = useTable<Registration>('registrations', 'last_name');
  const [editAcc, setEditAcc] = useState<Partial<Acc> | null>(null);
  const [editRoom, setEditRoom] = useState<Partial<Room> | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const active = regs.rows.filter((r) => r.status !== 'zrusena');
  const unassigned = active.filter((r) => !r.room_id);
  const occupants = (roomId: string) => active.filter((r) => r.room_id === roomId);
  const used = (roomId: string) => occupants(roomId).reduce((s, r) => s + r.persons, 0);

  const totalBeds = rooms.rows.reduce((s, r) => s + r.beds, 0);
  const housed = active.filter((r) => r.room_id).reduce((s, r) => s + r.persons, 0);
  const waiting = unassigned.reduce((s, r) => s + r.persons, 0);

  const assign = async (regId: string, roomId: string | null) => {
    setErr(null);
    try {
      await regs.save({ id: regId, room_id: roomId });
    } catch (e) {
      setErr(errMsg(e));
    }
  };

  const accFields: FieldDef[] = [
    { key: 'name', label: 'Názov', required: true, full: true },
    { key: 'status', label: 'Stav', type: 'select', options: toOptions(STATUS), required: true },
    { key: 'price_per_night', label: 'Cena za osobu a noc (€)', type: 'number' },
    { key: 'address', label: 'Adresa', full: true },
    { key: 'contact_name', label: 'Kontaktná osoba' },
    { key: 'contact_phone', label: 'Telefón', type: 'tel' },
    { key: 'contact_email', label: 'E-mail', type: 'email' },
    { key: 'notes', label: 'Poznámky', type: 'textarea', full: true },
  ];
  const roomFields: FieldDef[] = [
    { key: 'name', label: 'Izba (názov / číslo)', required: true },
    { key: 'beds', label: 'Počet lôžok', type: 'number', required: true },
    { key: 'notes', label: 'Poznámky', type: 'textarea', full: true },
  ];

  return (
    <div>
      <div className="page-head">
        <h1>Ubytovanie</h1>
        <button className="primary" onClick={() => setEditAcc({ status: 'navrh' })}>
          + Pridať ubytovanie
        </button>
      </div>
      <div className="stats">
        <Stat label="Lôžok spolu" value={totalBeds} />
        <Stat label="Ubytovaných osôb" value={housed} tone={housed > totalBeds ? 'bad' : undefined} />
        <Stat label="Čaká na izbu" value={waiting} sub={`${unassigned.length} prihlášok`} tone={waiting ? 'warn' : 'ok'} />
        <Stat label="Voľné lôžka" value={totalBeds - housed} tone={totalBeds - housed < waiting ? 'bad' : undefined} />
      </div>
      <ErrorBox error={err || accs.error || rooms.error} />

      <div className="split acc">
        <div>
          {accs.loading ? (
            <Loading />
          ) : accs.rows.length === 0 ? (
            <p className="muted">Zatiaľ nie je zadané žiadne ubytovanie.</p>
          ) : (
            accs.rows.map((a) => {
              const accRooms = rooms.rows.filter((r) => r.accommodation_id === a.id);
              const beds = accRooms.reduce((s, r) => s + r.beds, 0);
              const occ = accRooms.reduce((s, r) => s + used(r.id), 0);
              return (
                <section key={a.id} className="card">
                  <div className="page-head">
                    <div>
                      <h2>
                        {a.name} <Badge {...STATUS[a.status]} />
                      </h2>
                      <div className="muted small">
                        {occ}/{beds} lôžok · {money(a.price_per_night)} / noc
                        {a.contact_name && ` · ${a.contact_name}`}
                        {a.contact_phone && (
                          <>
                            {' · '}
                            <a href={`tel:${a.contact_phone}`}>{a.contact_phone}</a>
                          </>
                        )}
                      </div>
                    </div>
                    <div className="row">
                      <button onClick={() => setEditAcc(a)}>Upraviť</button>
                      <button className="primary" onClick={() => setEditRoom({ accommodation_id: a.id, beds: 2 })}>
                        + Izba
                      </button>
                    </div>
                  </div>
                  <div className="rooms">
                    {accRooms.map((r) => {
                      const u = used(r.id);
                      return (
                        <div key={r.id} className={'room' + (u > r.beds ? ' over' : u === r.beds ? ' full' : '')}>
                          <div className="room-head">
                            <button className="link" onClick={() => setEditRoom(r)}>
                              <b>{r.name}</b>
                            </button>
                            <span className="small">
                              {u}/{r.beds}
                            </span>
                          </div>
                          <ul className="plain small">
                            {occupants(r.id).map((p) => (
                              <li key={p.id}>
                                {fullName(p)}
                                {p.persons > 1 && <span className="muted"> +{p.persons - 1}</span>}
                                <button className="icon tiny" onClick={() => assign(p.id, null)} title="Odobrať z izby">
                                  ✕
                                </button>
                              </li>
                            ))}
                          </ul>
                          {u < r.beds && unassigned.length > 0 && (
                            <select value="" onChange={(e) => e.target.value && assign(e.target.value, r.id)}>
                              <option value="">+ ubytovať…</option>
                              {unassigned.map((p) => (
                                <option key={p.id} value={p.id} disabled={p.persons > r.beds - u}>
                                  {fullName(p)} ({p.persons} os.)
                                </option>
                              ))}
                            </select>
                          )}
                          {u > r.beds && <div className="error-text small">Izba je preplnená!</div>}
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })
          )}
        </div>

        <aside className="card">
          <h3>Čakajú na izbu ({waiting} os.)</h3>
          {unassigned.length === 0 ? (
            <p className="muted">Všetci sú ubytovaní.</p>
          ) : (
            <ul className="plain">
              {unassigned.map((p) => (
                <li key={p.id}>
                  <b>{fullName(p)}</b> <span className="muted">({p.persons} os.)</span>
                  {p.roommate_wish && <div className="small muted">chce bývať s: {p.roommate_wish}</div>}
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>

      {editAcc && (
        <EditModal<Acc>
          wide
          title={editAcc.id ? 'Upraviť ubytovanie' : 'Nové ubytovanie'}
          fields={accFields}
          initial={editAcc}
          onSave={accs.save}
          onDelete={editAcc.id ? () => accs.remove(editAcc.id!).then(() => Promise.all([rooms.reload(), regs.reload()])) : undefined}
          onClose={() => setEditAcc(null)}
          extra={(v, set) => (
            <div className="full-block">
              <h4>Poloha</h4>
              <LocationPicker lat={v.lat} lng={v.lng} onChange={(lat, lng, address) => set({ lat, lng, ...(address && !v.address ? { address } : {}) })} />
            </div>
          )}
        />
      )}
      {editRoom && (
        <EditModal<Room>
          title={editRoom.id ? 'Upraviť izbu' : 'Nová izba'}
          fields={roomFields}
          initial={editRoom}
          onSave={rooms.save}
          onDelete={editRoom.id ? () => rooms.remove(editRoom.id!).then(regs.reload) : undefined}
          onClose={() => setEditRoom(null)}
        />
      )}
    </div>
  );
}

import { useMemo, useState } from 'react';
import { useTable } from '../../lib/useTable';
import { useSettings } from '../../lib/useSettings';
import { participantUrl } from '../../lib/supabase';
import { downloadCsv, fmtShortDate, fullName, money, plural, REG_STATUS, regFee, toOptions } from '../../lib/format';
import type { Accommodation, Registration, Room } from '../../lib/types';
import { Badge, EditModal, ErrorBox, Loading, UpdatedBy, type FieldDef } from '../../components/ui';
import { QrImage } from '../../components/QrImage';

export default function Registrations() {
  const { rows, loading, error, save, remove } = useTable<Registration>('registrations', 'created_at', false);
  const rooms = useTable<Room>('rooms', 'name');
  const accs = useTable<Accommodation>('accommodations', 'name');
  const { settings } = useSettings();
  const [edit, setEdit] = useState<Partial<Registration> | null>(null);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('aktivne');
  const [pay, setPay] = useState('');

  const roomLabel = (id: string | null) => {
    const r = rooms.rows.find((x) => x.id === id);
    if (!r) return '';
    const a = accs.rows.find((x) => x.id === r.accommodation_id);
    return `${a?.name ?? ''} · ${r.name}`;
  };

  const filtered = useMemo(
    () =>
      rows.filter((r) => {
        if (status === 'aktivne' ? r.status === 'zrusena' : status && r.status !== status) return false;
        const fee = regFee(r, settings);
        if (pay === 'nezaplatene' && Number(r.paid_amount) >= fee) return false;
        if (pay === 'zaplatene' && Number(r.paid_amount) < fee) return false;
        if (pay === 'bez-izby' && r.room_id) return false;
        if (!q) return true;
        return `${r.first_name} ${r.last_name} ${r.email} ${r.phone ?? ''} ${r.companions ?? ''}`.toLowerCase().includes(q.toLowerCase());
      }),
    [rows, q, status, pay, settings],
  );

  const persons = filtered.reduce((s, r) => s + r.persons, 0);

  const fields: FieldDef[] = [
    { key: 'first_name', label: 'Meno', required: true },
    { key: 'last_name', label: 'Priezvisko', required: true },
    { key: 'email', label: 'E-mail', type: 'email', required: true },
    { key: 'phone', label: 'Telefón', type: 'tel' },
    { key: 'persons', label: 'Počet osôb', type: 'number', required: true },
    { key: 'status', label: 'Stav', type: 'select', options: toOptions(REG_STATUS), required: true },
    { key: 'companions', label: 'Ďalšie osoby (mená)', type: 'textarea', full: true },
    { key: 'roommate_wish', label: 'S kým chce bývať', full: true },
    { key: 'arrival_date', label: 'Príchod', type: 'date' },
    { key: 'departure_date', label: 'Odchod', type: 'date' },
    { key: 'meals', label: 'Strava' },
    { key: 'tshirt_sizes', label: 'Veľkosti tričiek', placeholder: 'napr. L, M' },
    { key: 'note', label: 'Poznámka účastníka', type: 'textarea', full: true },
    {
      key: 'fee',
      label: 'Poplatok (€)',
      type: 'number',
      hint: `prázdne = osoby × ${money(settings?.fee_per_person ?? 0)}`,
    },
    { key: 'paid_amount', label: 'Zaplatené (€)', type: 'number' },
    {
      key: 'room_id',
      label: 'Izba',
      type: 'select',
      full: true,
      options: rooms.rows.map((r) => ({ value: r.id, label: roomLabel(r.id) })),
    },
    { key: 'bag_given', label: 'Darčeková taška vydaná', type: 'checkbox' },
    { key: 'arrived', label: 'Prišiel/a na zraz', type: 'checkbox' },
    { key: 'internal_note', label: 'Interná poznámka (len organizátori)', type: 'textarea', full: true },
  ];

  const exportCsv = () =>
    downloadCsv('prihlasky.csv', [
      ['Meno', 'Priezvisko', 'E-mail', 'Telefón', 'Osoby', 'Ďalšie osoby', 'S kým bývať', 'Príchod', 'Odchod', 'Strava', 'Tričká', 'Stav', 'Poplatok', 'Zaplatené', 'Izba', 'Taška', 'Prišiel', 'Poznámka', 'Interná poznámka', 'Prihlásený'],
      ...filtered.map((r) => [
        r.first_name, r.last_name, r.email, r.phone, r.persons, r.companions, r.roommate_wish, r.arrival_date, r.departure_date,
        r.meals, r.tshirt_sizes, REG_STATUS[r.status].label, regFee(r, settings), r.paid_amount, roomLabel(r.room_id),
        r.bag_given ? 'áno' : 'nie', r.arrived ? 'áno' : 'nie', r.note, r.internal_note, r.created_at?.slice(0, 10),
      ]),
    ]);

  return (
    <div>
      <div className="page-head">
        <h1>Prihlášky</h1>
        <div className="row">
          <button onClick={exportCsv}>Export do Excelu (CSV)</button>
          <button className="primary" onClick={() => setEdit({ status: 'potvrdena', persons: 1, paid_amount: 0, source: 'admin' })}>
            + Pridať ručne
          </button>
        </div>
      </div>
      <div className="toolbar">
        <input placeholder="Hľadať meno, e-mail, telefón…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="aktivne">Bez zrušených</option>
          <option value="">Všetky</option>
          {toOptions(REG_STATUS).map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <select value={pay} onChange={(e) => setPay(e.target.value)}>
          <option value="">Platba aj izba: všetko</option>
          <option value="nezaplatene">Nezaplatené</option>
          <option value="zaplatene">Zaplatené</option>
          <option value="bez-izby">Bez izby</option>
        </select>
        <span className="muted">
          {plural(filtered.length, 'prihláška', 'prihlášky', 'prihlášok')} · {plural(persons, 'osoba', 'osoby', 'osôb')}
        </span>
      </div>
      <ErrorBox error={error} />
      {loading ? (
        <Loading />
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Meno</th>
                <th className="num">Osoby</th>
                <th>Kontakt</th>
                <th>Termín</th>
                <th>Tričká</th>
                <th>Izba</th>
                <th className="num">Platba</th>
                <th>Stav</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => {
                const fee = regFee(r, settings);
                const paidOk = Number(r.paid_amount) >= fee;
                return (
                  <tr key={r.id} className="clickable" onClick={() => setEdit(r)}>
                    <td>
                      <b>{fullName(r)}</b>
                      {r.bag_given && <span title="Taška vydaná"> 🎁</span>}
                      {r.arrived && <span title="Prišiel"> ✅</span>}
                      {r.companions && <div className="muted small">+ {r.companions}</div>}
                      <UpdatedBy by={r.updated_by} at={r.updated_at} />
                    </td>
                    <td className="num">{r.persons}</td>
                    <td>
                      <a href={`mailto:${r.email}`} onClick={(e) => e.stopPropagation()}>
                        {r.email}
                      </a>
                      {r.phone && (
                        <div>
                          <a href={`tel:${r.phone}`} onClick={(e) => e.stopPropagation()}>
                            {r.phone}
                          </a>
                        </div>
                      )}
                    </td>
                    <td className="small">
                      {fmtShortDate(r.arrival_date)}
                      {r.departure_date && ` – ${fmtShortDate(r.departure_date)}`}
                    </td>
                    <td>{r.tshirt_sizes}</td>
                    <td className="small">{roomLabel(r.room_id) || <span className="muted">—</span>}</td>
                    <td className={'num ' + (paidOk ? 'ok-text' : 'error-text')}>
                      {money(r.paid_amount)}
                      <div className="muted small">z {money(fee)}</div>
                    </td>
                    <td>
                      <Badge {...REG_STATUS[r.status]} />
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={8} className="muted">
                    Žiadne prihlášky.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {edit && (
        <EditModal<Registration>
          wide
          title={edit.id ? fullName(edit as Registration) : 'Nová prihláška'}
          fields={fields}
          initial={edit}
          onSave={(v) => save({ ...v, email: v.email?.toLowerCase().trim() })}
          onDelete={edit.id ? () => remove(edit.id!) : undefined}
          onClose={() => setEdit(null)}
          extra={(v) =>
            v.token ? (
              <div className="full-block qr-inline">
                <QrImage text={participantUrl(v.token)} size={120} />
                <div>
                  <b>Osobná stránka účastníka</b>
                  <br />
                  <a href={participantUrl(v.token)} target="_blank" rel="noreferrer">
                    Otvoriť
                  </a>{' '}
                  ·{' '}
                  <button type="button" className="link" onClick={() => navigator.clipboard.writeText(participantUrl(v.token!))}>
                    Kopírovať odkaz
                  </button>
                  <p className="muted small">Odkaz je tajný – kto ho má, vidí údaje tohto účastníka.</p>
                </div>
              </div>
            ) : null
          }
        />
      )}
    </div>
  );
}

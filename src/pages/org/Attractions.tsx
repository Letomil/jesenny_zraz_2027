import { useMemo, useState } from 'react';
import { useTable } from '../../lib/useTable';
import { entryFee, fmtDuration, money, STATUS, toOptions } from '../../lib/format';
import type { Attraction, Organizer } from '../../lib/types';
import { Badge, EditModal, ErrorBox, Loading, UpdatedBy, type FieldDef } from '../../components/ui';
import { LocationPicker, MapView } from '../../components/MapView';

export default function Attractions() {
  const { rows, loading, error, save, remove } = useTable<Attraction>('attractions', 'name');
  const orgs = useTable<Organizer>('organizers', 'name');
  const [edit, setEdit] = useState<Partial<Attraction> | null>(null);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [selected, setSelected] = useState<string | null>(null);

  const orgName = (email: string | null) => orgs.rows.find((o) => o.email === email)?.name ?? email ?? '';
  const filtered = useMemo(
    () =>
      rows.filter(
        (a) =>
          (!status || a.status === status) &&
          (!q || `${a.name} ${a.category ?? ''} ${a.address ?? ''} ${a.contact_name ?? ''}`.toLowerCase().includes(q.toLowerCase())),
      ),
    [rows, q, status],
  );

  const fields: FieldDef[] = [
    { key: 'name', label: 'Názov', required: true, full: true },
    { key: 'status', label: 'Stav', type: 'select', options: toOptions(STATUS), required: true },
    { key: 'category', label: 'Druh', placeholder: 'múzeum, reštaurácia, zastávka…' },
    { key: 'description', label: 'Popis', type: 'textarea', full: true },
    { key: 'address', label: 'Adresa', full: true },
    { key: 'contact_name', label: 'Kontaktná osoba' },
    { key: 'contact_phone', label: 'Telefón', type: 'tel' },
    { key: 'contact_email', label: 'E-mail', type: 'email' },
    {
      key: 'responsible',
      label: 'Má na starosti',
      type: 'select',
      options: orgs.rows.map((o) => ({ value: o.email, label: o.name })),
    },
    { key: 'visit_minutes', label: 'Odhadovaný čas na mieste (min)', type: 'number', min: 0, step: 1, hint: 'počíta sa do dĺžky okruhu' },
    { key: 'entry_fee', label: 'Vstupné na osobu (€)', type: 'number', min: 0, hint: 'ak je zadarmo, zadaj 0' },
    { key: 'price', label: 'Cena celkom (€)', type: 'number', hint: 'čo platí organizátor za celý zraz' },
    { key: 'deposit', label: 'Záloha (€)', type: 'number' },
    { key: 'notes', label: 'Poznámky (dohodnuté podmienky, otváracie hodiny…)', type: 'textarea', full: true },
  ];

  const withPos = filtered.filter((a) => a.lat != null && a.lng != null);
  const totals = filtered.filter((a) => a.status !== 'zrusene').reduce((s, a) => s + Number(a.price || 0), 0);

  return (
    <div>
      <div className="page-head">
        <h1>Atrakcie a miesta</h1>
        <button className="primary" onClick={() => setEdit({ status: 'navrh' })}>
          + Pridať atrakciu
        </button>
      </div>
      <div className="toolbar">
        <input placeholder="Hľadať…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">Všetky stavy</option>
          {toOptions(STATUS).map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <span className="muted">
          {filtered.length} miest · náklady {money(totals)}
        </span>
      </div>
      <ErrorBox error={error} />
      <div className="split attractions">
        <div className="table-wrap">
          {loading ? (
            <Loading />
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Názov</th>
                  <th className="num">Čas a vstupné</th>
                  <th>Stav</th>
                  <th>Kontakt</th>
                  <th className="num">Cena celkom</th>
                  <th>Má na starosti</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((a) => (
                  <tr
                    key={a.id}
                    className={'clickable' + (selected === a.id ? ' selected' : '')}
                    onClick={() => setEdit(a)}
                    onMouseEnter={() => setSelected(a.id)}
                  >
                    <td>
                      <b>{a.name}</b>
                      {a.lat == null && <small className="error-text"> · bez bodu na mape</small>}
                      <br />
                      <small className="muted">{a.category}</small> <UpdatedBy by={a.updated_by} at={a.updated_at} />
                    </td>
                    <td className="num nowrap">
                      {a.visit_minutes == null ? <small className="error-text">chýba čas</small> : fmtDuration(a.visit_minutes)}
                      <br />
                      <small className="muted">{a.entry_fee == null ? 'vstupné ?' : Number(a.entry_fee) ? `${money(a.entry_fee)} / os.` : entryFee(0)}</small>
                    </td>
                    <td>
                      <Badge {...STATUS[a.status]} />
                    </td>
                    <td>
                      {a.contact_name}
                      {a.contact_phone && (
                        <>
                          <br />
                          <a href={`tel:${a.contact_phone}`} onClick={(e) => e.stopPropagation()}>
                            {a.contact_phone}
                          </a>
                        </>
                      )}
                    </td>
                    <td className="num nowrap">
                      {money(a.price)}
                      {a.deposit != null && (
                        <>
                          <br />
                          <small className="muted">záloha {money(a.deposit)}</small>
                        </>
                      )}
                    </td>
                    <td>{orgName(a.responsible)}</td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={6} className="muted">
                      Zatiaľ tu nič nie je.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>
        <MapView
          height={520}
          fitKey={`${withPos.length}`}
          markers={withPos.map((a) => ({
            id: a.id,
            lat: a.lat!,
            lng: a.lng!,
            color: STATUS[a.status].color,
            label: selected === a.id ? '★' : '',
            popup: (
              <div>
                <b>{a.name}</b>
                <br />
                {STATUS[a.status].label}
                <br />
                <button className="link" onClick={() => setEdit(a)}>
                  Upraviť
                </button>
              </div>
            ),
          }))}
        />
      </div>

      {edit && (
        <EditModal<Attraction>
          wide
          title={edit.id ? 'Upraviť atrakciu' : 'Nová atrakcia'}
          fields={fields}
          initial={edit}
          onSave={save}
          onDelete={edit.id ? () => remove(edit.id!) : undefined}
          onClose={() => setEdit(null)}
          extra={(v, set) => (
            <div className="full-block">
              <h4>Bod na mape</h4>
              <LocationPicker
                lat={v.lat}
                lng={v.lng}
                onChange={(lat, lng, address) => set({ lat, lng, ...(address && !v.address ? { address } : {}) })}
              />
            </div>
          )}
        />
      )}
    </div>
  );
}

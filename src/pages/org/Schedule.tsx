import { useState } from 'react';
import { useTable } from '../../lib/useTable';
import { fmtDate, fmtTime, km, STATUS } from '../../lib/format';
import type { Attraction, Day, Organizer, ProgramItem, Route } from '../../lib/types';
import { Badge, EditModal, ErrorBox, Loading, type FieldDef } from '../../components/ui';

export default function Schedule() {
  const days = useTable<Day>('days', 'date');
  const items = useTable<ProgramItem>('program_items', 'start_time');
  const attractions = useTable<Attraction>('attractions', 'name');
  const routes = useTable<Route>('routes', 'name');
  const orgs = useTable<Organizer>('organizers', 'name');
  const [editDay, setEditDay] = useState<Partial<Day> | null>(null);
  const [editItem, setEditItem] = useState<Partial<ProgramItem> | null>(null);

  const dayFields: FieldDef[] = [
    { key: 'date', label: 'Dátum', type: 'date', required: true },
    { key: 'title', label: 'Názov dňa', placeholder: 'napr. Príjazd a registrácia' },
  ];
  const itemFields: FieldDef[] = [
    { key: 'start_time', label: 'Od', type: 'time' },
    { key: 'end_time', label: 'Do', type: 'time' },
    { key: 'title', label: 'Čo sa deje', required: true, full: true },
    { key: 'description', label: 'Popis (vidia aj účastníci)', type: 'textarea', full: true },
    {
      key: 'attraction_id',
      label: 'Miesto / atrakcia',
      type: 'select',
      options: attractions.rows.map((a) => ({ value: a.id, label: a.name })),
    },
    { key: 'route_id', label: 'Trasa (jazda)', type: 'select', options: routes.rows.map((r) => ({ value: r.id, label: r.selected ? r.name : `${r.name} (nevybraný variant)` })) },
    { key: 'responsible', label: 'Má na starosti', type: 'select', options: orgs.rows.map((o) => ({ value: o.email, label: o.name })) },
    { key: 'is_public', label: 'Ukázať účastníkom', type: 'checkbox' },
  ];

  const attr = (id: string | null) => attractions.rows.find((a) => a.id === id);
  const route = (id: string | null) => routes.rows.find((r) => r.id === id);
  const org = (email: string | null) => orgs.rows.find((o) => o.email === email);

  return (
    <div>
      <div className="page-head">
        <h1>Harmonogram</h1>
        <div className="row no-print">
          <button onClick={() => window.print()}>Tlačiť</button>
          <button className="primary" onClick={() => setEditDay({})}>
            + Pridať deň
          </button>
        </div>
      </div>
      <ErrorBox error={days.error || items.error} />
      {days.loading ? (
        <Loading />
      ) : days.rows.length === 0 ? (
        <p className="muted">Najprv pridaj dni zrazu (napr. piatok, sobota, nedeľa).</p>
      ) : (
        days.rows.map((d) => {
          const list = items.rows
            .filter((i) => i.day_id === d.id)
            .sort((a, b) => (a.start_time ?? '99').localeCompare(b.start_time ?? '99'));
          const dayKm = list.reduce((s, i) => s + Number(route(i.route_id)?.distance_km || 0), 0);
          return (
            <section key={d.id} className="card day">
              <div className="page-head">
                <h2>
                  {fmtDate(d.date)}
                  {d.title && <span className="muted"> · {d.title}</span>}
                </h2>
                <div className="row no-print">
                  <button onClick={() => setEditDay(d)}>Upraviť deň</button>
                  <button className="primary" onClick={() => setEditItem({ day_id: d.id, is_public: true })}>
                    + Bod programu
                  </button>
                </div>
              </div>
              {list.length === 0 ? (
                <p className="muted">Zatiaľ bez programu.</p>
              ) : (
                <table>
                  <tbody>
                    {list.map((i) => {
                      const a = attr(i.attraction_id);
                      const r = route(i.route_id);
                      return (
                        <tr key={i.id} className="clickable" onClick={() => setEditItem(i)}>
                          <td className="time">
                            {fmtTime(i.start_time)}
                            {i.end_time && `–${fmtTime(i.end_time)}`}
                          </td>
                          <td>
                            <b>{i.title}</b>
                            {!i.is_public && <small className="muted"> · len pre organizátorov</small>}
                            {i.description && <div className="muted pre">{i.description}</div>}
                          </td>
                          <td>
                            {a && (
                              <>
                                {a.name} <Badge {...STATUS[a.status]} />
                              </>
                            )}
                            {r && (
                              <div>
                                <span className="swatch" style={{ background: r.color ?? '#888' }} /> {r.name} · {km(r.distance_km)}
                              </div>
                            )}
                          </td>
                          <td className="muted">{org(i.responsible)?.name}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
              {dayKm > 0 && <p className="muted">Najazdené v tento deň: {km(dayKm)}</p>}
            </section>
          );
        })
      )}

      {editDay && (
        <EditModal<Day>
          title={editDay.id ? 'Upraviť deň' : 'Nový deň'}
          fields={dayFields}
          initial={editDay}
          onSave={days.save}
          onDelete={editDay.id ? () => days.remove(editDay.id!).then(items.reload) : undefined}
          onClose={() => setEditDay(null)}
        />
      )}
      {editItem && (
        <EditModal<ProgramItem>
          title={editItem.id ? 'Upraviť bod programu' : 'Nový bod programu'}
          fields={[
            { key: 'day_id', label: 'Deň', type: 'select', required: true, options: days.rows.map((d) => ({ value: d.id, label: fmtDate(d.date) })) },
            ...itemFields,
          ]}
          initial={editItem}
          onSave={items.save}
          onDelete={editItem.id ? () => items.remove(editItem.id!) : undefined}
          onClose={() => setEditItem(null)}
        />
      )}
    </div>
  );
}

import { useState } from 'react';
import { useAuth } from '../../lib/auth';
import { useTable } from '../../lib/useTable';
import { errMsg } from '../../lib/supabase';
import { fmtShortDate, TASK_STATUS, toOptions } from '../../lib/format';
import type { Attraction, Organizer, Task } from '../../lib/types';
import { Badge, EditModal, ErrorBox, Loading, type FieldDef } from '../../components/ui';

export default function Tasks() {
  const { organizer } = useAuth();
  const { rows, loading, error, save, remove } = useTable<Task>('tasks', 'due_date');
  const orgs = useTable<Organizer>('organizers', 'name');
  const attractions = useTable<Attraction>('attractions', 'name');
  const [edit, setEdit] = useState<Partial<Task> | null>(null);
  const [mine, setMine] = useState(false);
  const [showDone, setShowDone] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const today = new Date().toISOString().slice(0, 10);
  const list = rows
    .filter((t) => (!mine || t.assignee === organizer?.email) && (showDone || t.status !== 'done'))
    .sort((a, b) => (a.due_date ?? '9999').localeCompare(b.due_date ?? '9999'));

  const fields: FieldDef[] = [
    { key: 'title', label: 'Úloha', required: true, full: true },
    { key: 'description', label: 'Podrobnosti', type: 'textarea', full: true },
    { key: 'assignee', label: 'Kto', type: 'select', options: orgs.rows.map((o) => ({ value: o.email, label: o.name })) },
    { key: 'due_date', label: 'Termín', type: 'date' },
    { key: 'status', label: 'Stav', type: 'select', options: toOptions(TASK_STATUS), required: true },
    { key: 'attraction_id', label: 'Súvisí s atrakciou', type: 'select', options: attractions.rows.map((a) => ({ value: a.id, label: a.name })) },
  ];

  const toggle = async (t: Task) => {
    try {
      await save({ id: t.id, status: t.status === 'done' ? 'todo' : 'done' });
    } catch (e) {
      setErr(errMsg(e));
    }
  };

  return (
    <div>
      <div className="page-head">
        <h1>Úlohy</h1>
        <button className="primary" onClick={() => setEdit({ status: 'todo', assignee: organizer?.email })}>
          + Nová úloha
        </button>
      </div>
      <div className="toolbar">
        <label className="check">
          <input type="checkbox" checked={mine} onChange={(e) => setMine(e.target.checked)} /> len moje
        </label>
        <label className="check">
          <input type="checkbox" checked={showDone} onChange={(e) => setShowDone(e.target.checked)} /> ukázať hotové
        </label>
      </div>
      <ErrorBox error={err || error} />
      {loading ? (
        <Loading />
      ) : (
        <div className="table-wrap">
          <table>
            <tbody>
              {list.map((t) => (
                <tr key={t.id} className={'clickable' + (t.status === 'done' ? ' done' : '')} onClick={() => setEdit(t)}>
                  <td onClick={(e) => e.stopPropagation()}>
                    <input type="checkbox" checked={t.status === 'done'} onChange={() => toggle(t)} title="Hotovo" />
                  </td>
                  <td>
                    <b>{t.title}</b>
                    {t.description && <div className="muted small pre">{t.description}</div>}
                  </td>
                  <td>{orgs.rows.find((o) => o.email === t.assignee)?.name ?? <span className="muted">nikto</span>}</td>
                  <td className={t.due_date && t.due_date < today && t.status !== 'done' ? 'error-text' : ''}>{fmtShortDate(t.due_date)}</td>
                  <td className="small">{attractions.rows.find((a) => a.id === t.attraction_id)?.name}</td>
                  <td>
                    <Badge {...TASK_STATUS[t.status]} />
                  </td>
                </tr>
              ))}
              {list.length === 0 && (
                <tr>
                  <td className="muted">Žiadne úlohy.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
      {edit && (
        <EditModal<Task>
          title={edit.id ? 'Upraviť úlohu' : 'Nová úloha'}
          fields={fields}
          initial={edit}
          onSave={save}
          onDelete={edit.id ? () => remove(edit.id!) : undefined}
          onClose={() => setEdit(null)}
        />
      )}
    </div>
  );
}

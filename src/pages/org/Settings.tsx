import { useEffect, useState, type FormEvent } from 'react';
import { useAuth } from '../../lib/auth';
import { useSettings } from '../../lib/useSettings';
import { supabase, errMsg } from '../../lib/supabase';
import type { EventSettings, Organizer } from '../../lib/types';
import { EditModal, ErrorBox, FieldGrid, type FieldDef } from '../../components/ui';
import { LocationPicker } from '../../components/MapView';

const settingsFields: FieldDef[] = [
  { key: 'name', label: 'Názov zrazu', required: true, full: true },
  { key: 'club_name', label: 'Organizuje', full: true },
  { key: 'date_from', label: 'Od', type: 'date' },
  { key: 'date_to', label: 'Do', type: 'date' },
  { key: 'place', label: 'Miesto', full: true },
  { key: 'intro', label: 'Úvodný text na verejnej stránke', type: 'textarea', full: true },
  { key: 'contact', label: 'Kontakt pre účastníkov', type: 'textarea', full: true, placeholder: 'meno, telefón, e-mail' },
  { key: 'fee_per_person', label: 'Poplatok za osobu (€)', type: 'number' },
  { key: 'iban', label: 'IBAN na platby' },
  { key: 'payment_note', label: 'Pokyny k platbe', type: 'textarea', full: true, placeholder: 'do správy pre prijímateľa uveď meno a priezvisko' },
  { key: 'avg_speed_kmh', label: 'Priemerná rýchlosť kolóny (km/h)', type: 'number', hint: 'na odhad času jazdy' },
  { key: 'day_limit_hours', label: 'Limit dňa pre okruh (hodiny)', type: 'number', required: true, min: 0.5, max: 24, hint: 'jazda + zastávky; dlhší variant dostane upozornenie' },
  { key: 'registration_open', label: 'Prihlasovanie je otvorené', type: 'checkbox', full: true },
];

const orgFields: FieldDef[] = [
  { key: 'name', label: 'Meno', required: true },
  { key: 'email', label: 'E-mail', type: 'email', required: true },
  { key: 'phone', label: 'Telefón', type: 'tel' },
  { key: 'is_admin', label: 'Správca (môže meniť zoznam organizátorov)', type: 'checkbox', full: true },
];

export default function Settings() {
  const { organizer } = useAuth();
  const { settings, reload } = useSettings();
  const [form, setForm] = useState<Partial<EventSettings>>({});
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [orgs, setOrgs] = useState<Organizer[]>([]);
  const [editOrg, setEditOrg] = useState<Partial<Organizer> | null>(null);

  useEffect(() => {
    if (settings) setForm(settings);
  }, [settings]);

  const loadOrgs = async () => {
    const { data } = await supabase.from('organizers').select('*').order('name');
    setOrgs((data ?? []) as Organizer[]);
  };
  useEffect(() => {
    loadOrgs();
  }, []);

  const saveSettings = async (e: FormEvent) => {
    e.preventDefault();
    setErr(null);
    setMsg(null);
    const { id: _id, ...body } = form;
    delete (body as Record<string, unknown>).updated_at;
    delete (body as Record<string, unknown>).updated_by;
    const { error } = await supabase.from('event_settings').update(body).eq('id', 1);
    if (error) setErr(errMsg(error));
    else {
      setMsg('Uložené.');
      reload();
    }
  };

  const original = editOrg?.email;
  const saveOrg = async (v: Partial<Organizer>) => {
    const body = { name: v.name, email: v.email?.trim().toLowerCase(), phone: v.phone ?? null, is_admin: !!v.is_admin };
    const { error } = original
      ? await supabase.from('organizers').update(body).eq('email', original)
      : await supabase.from('organizers').insert(body);
    if (error) throw new Error(errMsg(error));
    await loadOrgs();
  };
  const deleteOrg = async () => {
    if (original === organizer?.email) throw new Error('Seba odstrániť nemôžeš.');
    const { error } = await supabase.from('organizers').delete().eq('email', original!);
    if (error) throw new Error(errMsg(error));
    await loadOrgs();
  };

  return (
    <div>
      <h1>Nastavenia</h1>
      <section className="card">
        <h2>Zraz</h2>
        <form onSubmit={saveSettings}>
          <FieldGrid fields={settingsFields} value={form} set={(p) => setForm((f) => ({ ...f, ...p }))} />
          <h4>Základňa zrazu na mape</h4>
          <p className="muted small">Odtiaľto štartujú a sem sa vracajú všetky nové varianty okruhov.</p>
          {form.id && (
            <LocationPicker
              lat={form.base_lat}
              lng={form.base_lng}
              onChange={(base_lat, base_lng) => setForm((f) => ({ ...f, base_lat, base_lng }))}
            />
          )}
          <ErrorBox error={err} />
          <div className="actions">
            {msg && <span className="ok-text">{msg}</span>}
            <span className="spacer" />
            <button className="primary">Uložiť nastavenia</button>
          </div>
        </form>
      </section>

      <section className="card">
        <div className="page-head">
          <h2>Organizátori</h2>
          {organizer?.is_admin && (
            <button className="primary" onClick={() => setEditOrg({})}>
              + Pridať organizátora
            </button>
          )}
        </div>
        <p className="muted small">
          Prihlásiť sa môže len e-mail z tohto zoznamu. Nový organizátor sa prihlási na stránke „Pre organizátorov“ svojím e-mailom.
        </p>
        <table>
          <tbody>
            {orgs.map((o) => (
              <tr key={o.email} className={organizer?.is_admin ? 'clickable' : ''} onClick={() => organizer?.is_admin && setEditOrg(o)}>
                <td>
                  <b>{o.name}</b>
                  {o.is_admin && <span className="muted"> · správca</span>}
                </td>
                <td>{o.email}</td>
                <td>{o.phone && <a href={`tel:${o.phone}`}>{o.phone}</a>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {editOrg && (
        <EditModal<Organizer>
          title={original ? 'Upraviť organizátora' : 'Nový organizátor'}
          fields={orgFields}
          initial={editOrg}
          onSave={saveOrg}
          onDelete={original ? deleteOrg : undefined}
          onClose={() => setEditOrg(null)}
        />
      )}
    </div>
  );
}

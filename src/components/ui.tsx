import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { errMsg } from '../lib/supabase';

export function Badge({ label, color }: { label: string; color: string }) {
  return (
    <span className="badge" style={{ background: color }}>
      {label}
    </span>
  );
}

export function Modal({
  title,
  onClose,
  children,
  wide,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="modal-backdrop">
      <div className={'modal' + (wide ? ' wide' : '')} role="dialog" aria-label={title}>
        <div className="modal-head">
          <h3>{title}</h3>
          <button type="button" className="icon" onClick={onClose} aria-label="Zavrieť">
            ×
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export type FieldType = 'text' | 'textarea' | 'number' | 'select' | 'date' | 'time' | 'checkbox' | 'email' | 'tel' | 'color';

export interface FieldDef {
  key: string;
  label: string;
  type?: FieldType;
  options?: { value: string; label: string }[];
  required?: boolean;
  full?: boolean;
  placeholder?: string;
  hint?: string;
  min?: number;
  max?: number;
  step?: number;
}

type Value = string | number | boolean | null | undefined;

export function Field({ def, value, onChange }: { def: FieldDef; value: Value; onChange: (v: Value) => void }) {
  const type = def.type ?? 'text';
  const str = value == null ? '' : String(value);
  if (type === 'checkbox')
    return (
      <label className={'check' + (def.full ? ' full' : '')}>
        <input type="checkbox" checked={!!value} onChange={(e) => onChange(e.target.checked)} /> {def.label}
      </label>
    );
  let input: ReactNode;
  if (type === 'textarea')
    input = (
      <textarea
        rows={3}
        value={str}
        required={def.required}
        placeholder={def.placeholder}
        onChange={(e) => onChange(e.target.value === '' ? null : e.target.value)}
      />
    );
  else if (type === 'select')
    input = (
      <select value={str} required={def.required} onChange={(e) => onChange(e.target.value === '' ? null : e.target.value)}>
        {(!def.required || str === '') && <option value="">—</option>}
        {def.options?.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    );
  else if (type === 'number')
    input = (
      <input
        type="number"
        step={def.step ?? 'any'}
        min={def.min}
        max={def.max}
        value={str}
        required={def.required}
        placeholder={def.placeholder}
        onChange={(e) => onChange(e.target.value === '' ? null : Number(e.target.value))}
      />
    );
  else
    input = (
      <input
        type={type}
        value={type === 'time' ? str.slice(0, 5) : str}
        required={def.required}
        placeholder={def.placeholder}
        onChange={(e) => onChange(e.target.value === '' ? null : e.target.value)}
      />
    );
  return (
    <label className={'field' + (def.full ? ' full' : '')}>
      <span>
        {def.label}
        {def.required && ' *'}
      </span>
      {input}
      {def.hint && <small className="muted">{def.hint}</small>}
    </label>
  );
}

export function FieldGrid<T extends object>({
  fields,
  value,
  set,
}: {
  fields: FieldDef[];
  value: Partial<T>;
  set: (patch: Partial<T>) => void;
}) {
  return (
    <div className="grid">
      {fields.map((f) => (
        <Field
          key={f.key}
          def={f}
          value={(value as Record<string, Value>)[f.key]}
          onChange={(v) => set({ [f.key]: v } as Partial<T>)}
        />
      ))}
    </div>
  );
}

/** Formulár v okne: polia + Uložiť / Zrušiť / Zmazať. */
export function EditModal<T extends object>({
  title,
  fields,
  initial,
  onSave,
  onDelete,
  onClose,
  extra,
  wide,
}: {
  title: string;
  fields: FieldDef[];
  initial: Partial<T>;
  onSave: (v: Partial<T>) => Promise<unknown>;
  onDelete?: () => Promise<unknown>;
  onClose: () => void;
  extra?: (v: Partial<T>, set: (patch: Partial<T>) => void) => ReactNode;
  wide?: boolean;
}) {
  const [v, setV] = useState<Partial<T>>(initial);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const set = (patch: Partial<T>) => setV((p) => ({ ...p, ...patch }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      await onSave(v);
      onClose();
    } catch (e) {
      setErr(errMsg(e));
      setBusy(false);
    }
  };
  const del = async () => {
    if (!onDelete || !confirm('Naozaj zmazať? Túto akciu nejde vrátiť.')) return;
    setBusy(true);
    try {
      await onDelete();
      onClose();
    } catch (e) {
      setErr(errMsg(e));
      setBusy(false);
    }
  };

  return (
    <Modal title={title} onClose={onClose} wide={wide}>
      <form onSubmit={submit}>
        <FieldGrid fields={fields} value={v} set={set} />
        {extra?.(v, set)}
        {err && <p className="error">{err}</p>}
        <div className="actions">
          {onDelete && (
            <button type="button" className="danger" onClick={del} disabled={busy}>
              Zmazať
            </button>
          )}
          <span className="spacer" />
          <button type="button" onClick={onClose}>
            Zrušiť
          </button>
          <button className="primary" disabled={busy}>
            {busy ? 'Ukladám…' : 'Uložiť'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function Loading() {
  return <p className="muted">Načítavam…</p>;
}

export function ErrorBox({ error }: { error: string | null }) {
  return error ? <p className="error">{error}</p> : null;
}

export function Stat({ label, value, sub, tone }: { label: string; value: ReactNode; sub?: ReactNode; tone?: 'ok' | 'warn' | 'bad' }) {
  return (
    <div className={'stat' + (tone ? ' ' + tone : '')}>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      {sub && <div className="stat-sub">{sub}</div>}
    </div>
  );
}

export function UpdatedBy({ by, at }: { by?: string | null; at?: string }) {
  if (!by) return null;
  return (
    <small className="muted">
      upravil {by} {at ? new Date(at).toLocaleString('sk-SK', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' }) : ''}
    </small>
  );
}

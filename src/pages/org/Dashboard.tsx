import { Link } from 'react-router-dom';
import { useAuth } from '../../lib/auth';
import { useSettings } from '../../lib/useSettings';
import { useTable } from '../../lib/useTable';
import { countSizes, fmtDate, km, money, regFee, STATUS } from '../../lib/format';
import type { Attraction, Registration, Room, Route, Task } from '../../lib/types';
import { Badge, ErrorBox, Stat } from '../../components/ui';

export default function Dashboard() {
  const { organizer } = useAuth();
  const { settings } = useSettings();
  const regs = useTable<Registration>('registrations');
  const rooms = useTable<Room>('rooms');
  const tasks = useTable<Task>('tasks', 'due_date');
  const attractions = useTable<Attraction>('attractions', 'name');
  const routes = useTable<Route>('routes', 'name');

  const active = regs.rows.filter((r) => r.status !== 'zrusena');
  const persons = active.reduce((s, r) => s + r.persons, 0);
  const expected = active.reduce((s, r) => s + regFee(r, settings), 0);
  const paid = active.reduce((s, r) => s + Number(r.paid_amount || 0), 0);
  const unpaid = active.filter((r) => Number(r.paid_amount || 0) < regFee(r, settings)).length;
  const beds = rooms.rows.reduce((s, r) => s + r.beds, 0);
  const housed = active.filter((r) => r.room_id).reduce((s, r) => s + r.persons, 0);
  const sizes = Object.entries(countSizes(active.map((r) => r.tshirt_sizes))).sort();

  const today = new Date().toISOString().slice(0, 10);
  const open = tasks.rows.filter((t) => t.status !== 'done');
  const overdue = open.filter((t) => t.due_date && t.due_date < today);
  const mine = open.filter((t) => t.assignee === organizer?.email);

  const liveAttr = attractions.rows.filter((a) => a.status !== 'zrusene');
  const notAgreed = liveAttr.filter((a) => a.status === 'navrh');
  const costs = liveAttr.reduce((s, a) => s + Number(a.price || 0), 0);
  const chosen = routes.rows.filter((r) => r.selected);
  const totalKm = chosen.reduce((s, r) => s + Number(r.distance_km || 0), 0);

  return (
    <div>
      <h1>Ahoj {organizer?.name.split(' ')[0]}!</h1>
      <p className="muted">
        {settings?.name}
        {settings?.date_from && ` · ${fmtDate(settings.date_from)}`}
        {settings?.place && ` · ${settings.place}`}
        {settings && ` · prihlasovanie ${settings.registration_open ? 'otvorené' : 'zatvorené'}`}
      </p>
      <ErrorBox error={regs.error || tasks.error || attractions.error} />

      <div className="stats">
        <Stat label="Prihlášky" value={active.length} sub={`${active.filter((r) => r.status === 'nova').length} nových na potvrdenie`} />
        <Stat label="Osôb spolu" value={persons} />
        <Stat
          label="Platby"
          value={money(paid)}
          sub={`z ${money(expected)} · ${unpaid} nezaplatených`}
          tone={unpaid ? 'warn' : 'ok'}
        />
        <Stat
          label="Ubytovanie"
          value={`${housed} / ${beds}`}
          sub={`${persons - housed} osôb bez izby`}
          tone={housed > beds ? 'bad' : persons - housed ? 'warn' : 'ok'}
        />
        <Stat label="Otvorené úlohy" value={open.length} sub={`${overdue.length} po termíne · ${mine.length} mojich`} tone={overdue.length ? 'bad' : undefined} />
        <Stat label="Atrakcie" value={liveAttr.length} sub={`${notAgreed.length} ešte nedohodnutých · náklady ${money(costs)}`} />
        <Stat
          label="Varianty okruhov"
          value={routes.rows.length}
          sub={chosen.length ? `vybrané ${chosen.length} · spolu ${km(totalKm)}` : 'zatiaľ nie je vybraný žiadny'}
        />
      </div>

      <div className="two-col">
        <section className="card">
          <h2>Moje úlohy</h2>
          {mine.length === 0 ? (
            <p className="muted">Nemáš žiadne otvorené úlohy.</p>
          ) : (
            <ul className="plain">
              {mine.map((t) => (
                <li key={t.id}>
                  {t.title}{' '}
                  {t.due_date && <small className={t.due_date < today ? 'error-text' : 'muted'}>do {fmtDate(t.due_date, false)}</small>}
                </li>
              ))}
            </ul>
          )}
          <Link to="/org/ulohy">Všetky úlohy →</Link>
        </section>

        <section className="card">
          <h2>Čo ešte nie je dohodnuté</h2>
          {notAgreed.length === 0 ? (
            <p className="muted">Všetky atrakcie sú dohodnuté.</p>
          ) : (
            <ul className="plain">
              {notAgreed.map((a) => (
                <li key={a.id}>
                  <Badge {...STATUS[a.status]} /> {a.name}
                </li>
              ))}
            </ul>
          )}
          <Link to="/org/atrakcie">Atrakcie →</Link>
        </section>

        <section className="card">
          <h2>Tričká</h2>
          {sizes.length === 0 ? (
            <p className="muted">Zatiaľ nikto nezadal veľkosť.</p>
          ) : (
            <table className="compact">
              <tbody>
                {sizes.map(([s, n]) => (
                  <tr key={s}>
                    <td>{s}</td>
                    <td className="num">{n}×</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </div>
    </div>
  );
}

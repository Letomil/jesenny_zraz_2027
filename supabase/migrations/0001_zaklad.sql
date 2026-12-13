-- =====================================================================
-- Jesenný zraz 2027 – databáza
-- Spusti celý súbor raz v Supabase: SQL Editor → New query → Run.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- Organizátori a nastavenia
-- ---------------------------------------------------------------------
create table public.organizers (
  email      text primary key check (email = lower(email)),
  name       text not null,
  phone      text,
  is_admin   boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.event_settings (
  id                int primary key default 1 check (id = 1),
  name              text not null default 'Jesenný zraz historických skútrov 2027',
  club_name         text default 'Tatran Manet Klub · Skutr Klub CZ',
  date_from         date,
  date_to           date,
  place             text,
  intro             text,
  contact           text,
  fee_per_person    numeric(10,2),
  iban              text,
  payment_note      text,
  registration_open boolean not null default false,
  avg_speed_kmh     numeric(5,1) not null default 40,
  updated_by        text,
  updated_at        timestamptz not null default now()
);
insert into public.event_settings (id) values (1);

-- Je prihlásený používateľ organizátor / admin?
create or replace function public.is_organizer() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from organizers
                 where email = lower(coalesce(auth.jwt() ->> 'email', '')));
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from organizers
                 where email = lower(coalesce(auth.jwt() ->> 'email', '')) and is_admin);
$$;

-- Kto a kedy naposledy menil záznam
create or replace function public.set_audit() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  new.updated_by := coalesce(auth.jwt() ->> 'email', new.updated_by);
  return new;
end $$;

-- ---------------------------------------------------------------------
-- Program
-- ---------------------------------------------------------------------
create table public.days (
  id         uuid primary key default gen_random_uuid(),
  date       date not null,
  title      text,
  created_at timestamptz not null default now(),
  updated_by text,
  updated_at timestamptz not null default now()
);

create table public.attractions (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  category      text,
  description   text,
  lat           double precision,
  lng           double precision,
  address       text,
  contact_name  text,
  contact_phone text,
  contact_email text,
  price         numeric(10,2),
  deposit       numeric(10,2),
  status        text not null default 'navrh'
                check (status in ('navrh','dohodnute','zaplatene','zrusene')),
  responsible   text references public.organizers(email) on update cascade on delete set null,
  notes         text,
  created_at    timestamptz not null default now(),
  updated_by    text,
  updated_at    timestamptz not null default now()
);

create table public.routes (
  id          uuid primary key default gen_random_uuid(),
  day_id      uuid references public.days(id) on delete set null,
  name        text not null,
  color       text default '#c2410c',
  stops       jsonb not null default '[]'::jsonb,  -- [{name, lat, lng, attraction_id}]
  geometry    jsonb,                               -- [[lat, lng], ...]
  distance_km numeric(8,2),
  routed      boolean not null default false,      -- true = po cestách, false = vzdušnou čiarou
  is_public   boolean not null default true,
  notes       text,
  created_at  timestamptz not null default now(),
  updated_by  text,
  updated_at  timestamptz not null default now()
);

create table public.program_items (
  id            uuid primary key default gen_random_uuid(),
  day_id        uuid not null references public.days(id) on delete cascade,
  start_time    time,
  end_time      time,
  title         text not null,
  description   text,
  attraction_id uuid references public.attractions(id) on delete set null,
  route_id      uuid references public.routes(id) on delete set null,
  responsible   text references public.organizers(email) on update cascade on delete set null,
  is_public     boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_by    text,
  updated_at    timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Ubytovanie
-- ---------------------------------------------------------------------
create table public.accommodations (
  id              uuid primary key default gen_random_uuid(),
  name            text not null,
  address         text,
  lat             double precision,
  lng             double precision,
  contact_name    text,
  contact_phone   text,
  contact_email   text,
  price_per_night numeric(10,2),
  status          text not null default 'navrh'
                  check (status in ('navrh','dohodnute','zaplatene','zrusene')),
  notes           text,
  created_at      timestamptz not null default now(),
  updated_by      text,
  updated_at      timestamptz not null default now()
);

create table public.rooms (
  id               uuid primary key default gen_random_uuid(),
  accommodation_id uuid not null references public.accommodations(id) on delete cascade,
  name             text not null,
  beds             int not null default 2 check (beds >= 0),
  notes            text,
  created_at       timestamptz not null default now(),
  updated_by       text,
  updated_at       timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Prihlášky
-- ---------------------------------------------------------------------
create table public.registrations (
  id             uuid primary key default gen_random_uuid(),
  first_name     text not null,
  last_name      text not null,
  email          text not null,
  phone          text,
  persons        int not null default 1 check (persons between 1 and 20),
  companions     text,
  roommate_wish  text,
  arrival_date   date,
  departure_date date,
  meals          text,
  tshirt_sizes   text,
  note           text,
  status         text not null default 'nova' check (status in ('nova','potvrdena','zrusena')),
  fee            numeric(10,2),          -- prázdne = osoby × poplatok z nastavení
  paid_amount    numeric(10,2) not null default 0,
  room_id        uuid references public.rooms(id) on delete set null,
  token          text not null unique default encode(gen_random_bytes(16), 'hex'),
  bag_given      boolean not null default false,
  arrived        boolean not null default false,
  source         text not null default 'web',
  internal_note  text,
  created_at     timestamptz not null default now(),
  updated_by     text,
  updated_at     timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Úlohy organizátorov
-- ---------------------------------------------------------------------
create table public.tasks (
  id            uuid primary key default gen_random_uuid(),
  title         text not null,
  description   text,
  assignee      text references public.organizers(email) on update cascade on delete set null,
  due_date      date,
  status        text not null default 'todo' check (status in ('todo','doing','done')),
  attraction_id uuid references public.attractions(id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_by    text,
  updated_at    timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Prístupové práva (Row Level Security)
-- ---------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['days','attractions','routes','program_items',
                           'accommodations','rooms','registrations','tasks'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy org_all on public.%I for all to authenticated
                    using (public.is_organizer()) with check (public.is_organizer())', t);
    execute format('create trigger audit before insert or update on public.%I
                    for each row execute function public.set_audit()', t);
  end loop;
end $$;

alter table public.organizers enable row level security;
create policy org_read  on public.organizers for select to authenticated using (public.is_organizer());
create policy adm_write on public.organizers for all    to authenticated
  using (public.is_admin()) with check (public.is_admin());

alter table public.event_settings enable row level security;
create policy public_read on public.event_settings for select to anon, authenticated using (true);
create policy org_update  on public.event_settings for update to authenticated
  using (public.is_organizer()) with check (public.is_organizer());
create trigger audit before update on public.event_settings
  for each row execute function public.set_audit();

-- Prístup cez Data API (nové Supabase projekty ho už nedávajú automaticky).
-- Čo kto reálne uvidí, ďalej obmedzujú pravidlá RLS vyššie.
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on
  public.organizers, public.days, public.attractions, public.routes, public.program_items,
  public.accommodations, public.rooms, public.registrations, public.tasks
  to authenticated;
grant select on public.event_settings to anon, authenticated;
grant update on public.event_settings to authenticated;

-- ---------------------------------------------------------------------
-- Verejná prihláška (formulár na webe)
-- ---------------------------------------------------------------------
create or replace function public.submit_registration(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  s       event_settings;
  v_email text := lower(trim(coalesce(p ->> 'email', '')));
begin
  select * into s from event_settings where id = 1;
  if not found or not s.registration_open then
    raise exception 'Prihlasovanie je momentálne zatvorené.';
  end if;

  -- skryté pole proti robotom: človek ho nevyplní
  if coalesce(p ->> 'website', '') <> '' then
    return jsonb_build_object('ok', true);
  end if;

  if coalesce(trim(p ->> 'first_name'), '') = '' or coalesce(trim(p ->> 'last_name'), '') = '' then
    raise exception 'Vyplň meno a priezvisko.';
  end if;
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'Neplatný e-mail.';
  end if;
  if (select count(*) from registrations
       where email = v_email and created_at > now() - interval '1 hour') >= 3 then
    raise exception 'Z tohto e-mailu prišlo priveľa prihlášok, skús to neskôr.';
  end if;
  if (select count(*) from registrations where created_at > now() - interval '1 minute') >= 20 then
    raise exception 'Systém je práve vyťažený, skús to o chvíľu.';
  end if;

  insert into registrations (first_name, last_name, email, phone, persons, companions,
                             roommate_wish, arrival_date, departure_date, meals,
                             tshirt_sizes, note, source)
  values (left(trim(p ->> 'first_name'), 100),
          left(trim(p ->> 'last_name'), 100),
          left(v_email, 200),
          left(p ->> 'phone', 50),
          greatest(1, least(10, coalesce(nullif(p ->> 'persons', '')::int, 1))),
          left(p ->> 'companions', 1000),
          left(p ->> 'roommate_wish', 500),
          nullif(p ->> 'arrival_date', '')::date,
          nullif(p ->> 'departure_date', '')::date,
          left(p ->> 'meals', 300),
          left(p ->> 'tshirt_sizes', 200),
          left(p ->> 'note', 2000),
          'web');

  return jsonb_build_object('ok', true);
end $$;

-- ---------------------------------------------------------------------
-- Stránka účastníka (QR kód → #/u/<token>)
-- ---------------------------------------------------------------------
create or replace function public.participant_view(p_token text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  r   registrations;
  s   event_settings;
  res jsonb;
begin
  if p_token is null or length(p_token) < 20 then return null; end if;
  select * into r from registrations where token = p_token and status <> 'zrusena';
  if not found then return null; end if;
  select * into s from event_settings where id = 1;

  res := jsonb_build_object(
    'participant', jsonb_build_object(
        'first_name', r.first_name, 'last_name', r.last_name, 'persons', r.persons,
        'companions', r.companions, 'arrival_date', r.arrival_date,
        'departure_date', r.departure_date, 'tshirt_sizes', r.tshirt_sizes,
        'meals', r.meals, 'bag_given', r.bag_given, 'status', r.status,
        'fee', coalesce(r.fee, r.persons * coalesce(s.fee_per_person, 0)),
        'paid_amount', r.paid_amount),
    'room', (select jsonb_build_object('room', rm.name, 'accommodation', a.name,
                                       'address', a.address, 'lat', a.lat, 'lng', a.lng)
               from rooms rm join accommodations a on a.id = rm.accommodation_id
              where rm.id = r.room_id),
    'event', jsonb_build_object(
        'name', s.name, 'club_name', s.club_name, 'date_from', s.date_from,
        'date_to', s.date_to, 'place', s.place, 'contact', s.contact,
        'iban', s.iban, 'payment_note', s.payment_note),
    'days', (select coalesce(jsonb_agg(jsonb_build_object(
                'id', d.id, 'date', d.date, 'title', d.title,
                'items', (select coalesce(jsonb_agg(jsonb_build_object(
                              'start_time', pi.start_time, 'end_time', pi.end_time,
                              'title', pi.title, 'description', pi.description,
                              'place', at.name, 'lat', at.lat, 'lng', at.lng,
                              'route_id', pi.route_id)
                            order by pi.start_time nulls last), '[]'::jsonb)
                            from program_items pi
                            left join attractions at on at.id = pi.attraction_id
                           where pi.day_id = d.id and pi.is_public))
              order by d.date), '[]'::jsonb)
               from days d),
    'routes', (select coalesce(jsonb_agg(jsonb_build_object(
                  'id', ro.id, 'name', ro.name, 'day_id', ro.day_id, 'color', ro.color,
                  'geometry', ro.geometry, 'distance_km', ro.distance_km, 'stops', ro.stops)
                order by ro.name), '[]'::jsonb)
                 from routes ro where ro.is_public)
  );
  return res;
end $$;

revoke execute on function public.submit_registration(jsonb) from public;
revoke execute on function public.participant_view(text)    from public;
grant  execute on function public.submit_registration(jsonb) to anon, authenticated;
grant  execute on function public.participant_view(text)    to anon, authenticated;

-- ---------------------------------------------------------------------
-- (Voliteľné) Auth hook: účet si môže vytvoriť len e-mail zo zoznamu organizátorov.
-- Zapína sa v Authentication → Hooks → Before User Created → Postgres → hook_before_user_created
-- ---------------------------------------------------------------------
create or replace function public.hook_before_user_created(event jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from organizers where email = lower(event -> 'user' ->> 'email')) then
    return '{}'::jsonb;
  end if;
  return jsonb_build_object('error', jsonb_build_object(
    'http_code', 403, 'message', 'Tento e-mail nie je v zozname organizátorov.'));
end $$;
revoke execute on function public.hook_before_user_created(jsonb) from public, anon, authenticated;
grant  execute on function public.hook_before_user_created(jsonb) to supabase_auth_admin;

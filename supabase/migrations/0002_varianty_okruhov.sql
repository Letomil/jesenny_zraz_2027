-- =====================================================================
-- Jesenný zraz 2027 – atrakcie (čas, vstupné) a varianty okruhov
-- Spusti celý súbor v Supabase: SQL Editor → New query → Run.
-- Dá sa spustiť aj opakovane, nič nemaže.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Atrakcie: odhadovaný čas na mieste a vstupné na osobu
-- (price = cena celkom pre celý zraz, tá ostáva)
-- ---------------------------------------------------------------------
alter table public.attractions
  add column if not exists visit_minutes int           check (visit_minutes >= 0),
  add column if not exists entry_fee     numeric(10,2) check (entry_fee >= 0);

-- ---------------------------------------------------------------------
-- Nastavenia: základňa zrazu (štart a cieľ okruhov) a limit dňa
-- ---------------------------------------------------------------------
alter table public.event_settings
  add column if not exists base_lat        double precision,
  add column if not exists base_lng        double precision,
  add column if not exists day_limit_hours numeric(4,1) not null default 7
                                           check (day_limit_hours > 0 and day_limit_hours <= 24);

-- ---------------------------------------------------------------------
-- Trasy = varianty okruhov. selected = víťaz na deň day_id.
-- Účastníci vidia len vybraný okruh, ktorý má zapnuté „ukázať účastníkom“.
-- ---------------------------------------------------------------------
alter table public.routes
  add column if not exists selected boolean not null default false;
alter table public.routes alter column is_public set default false;

-- Bez dňa niet víťaza (aj keď sa deň zmaže), nevybraný variant je vždy skrytý.
create or replace function public.route_visibility() returns trigger
language plpgsql as $$
begin
  if new.day_id is null then new.selected := false; end if;
  if not new.selected then new.is_public := false; end if;
  return new;
end $$;

create or replace trigger route_visibility before insert or update on public.routes
  for each row execute function public.route_visibility();

-- Doterajšie trasy boli verejné automaticky, nie výberom: skryť, kým ich niekto nevyberie.
update public.routes set is_public = false where is_public and not selected;

-- Na jeden deň najviac jeden víťaz
create unique index if not exists routes_one_selected_per_day
  on public.routes (day_id) where selected;

-- Výber víťaza na deň naraz so zrušením predošlého (p_day prázdny = zrušiť výber).
-- Beží s právami volajúceho, takže platia pravidlá RLS.
create or replace function public.select_route(p_route uuid, p_day uuid) returns void
language plpgsql set search_path = public as $$
begin
  update routes set selected = false, day_id = null
   where selected and day_id = p_day and id <> p_route;
  update routes set selected = (p_day is not null), day_id = p_day, is_public = false
   where id = p_route;
  if not found then raise exception 'Variant sa nenašiel, obnov stránku.'; end if;
end $$;
revoke execute on function public.select_route(uuid, uuid) from public, anon;
grant  execute on function public.select_route(uuid, uuid) to authenticated;

-- ---------------------------------------------------------------------
-- Stránka účastníka: oproti 0001 pribudla len podmienka „and ro.selected“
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
                 from routes ro where ro.is_public and ro.selected)
  );
  return res;
end $$;

-- Data API nech hneď vidí nové stĺpce
notify pgrst, 'reload schema';

-- Applied to the "Worn Sports" Supabase project on 2026-12-07 (migration: initial_schema).
create type public.gear_type as enum ('board','bindings','boots','goggles','outerwear');
create type public.conditions as enum ('powder','groomers','ice','park');
create type public.care_kind as enum ('wax','tune');
create type public.ride_source as enum ('manual','health','strava');

create table public.resorts (
  id text primary key,
  name text not null,
  region text not null
);

create table public.gear (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  type public.gear_type not null,
  brand text not null,
  model text not null,
  size text,
  price numeric(10,2) check (price >= 0),
  purchased_at date,
  prior_days integer not null default 0 check (prior_days >= 0),
  est_lifespan_days integer not null check (est_lifespan_days > 0),
  retired_at date,
  created_at timestamptz not null default now()
);

create table public.ride_days (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  date date not null,
  resort_id text references public.resorts(id),
  conditions public.conditions,
  source public.ride_source not null default 'manual',
  created_at timestamptz not null default now()
);

create table public.ride_day_gear (
  ride_day_id uuid not null references public.ride_days(id) on delete cascade,
  gear_id uuid not null references public.gear(id) on delete cascade,
  primary key (ride_day_id, gear_id)
);

create table public.care_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  gear_id uuid not null references public.gear(id) on delete cascade,
  kind public.care_kind not null,
  done_at date not null default current_date,
  created_at timestamptz not null default now()
);

create index gear_user_id_idx on public.gear(user_id);
create index ride_days_user_id_idx on public.ride_days(user_id);
create index ride_days_resort_id_idx on public.ride_days(resort_id);
create index ride_day_gear_gear_id_idx on public.ride_day_gear(gear_id);
create index care_events_user_id_idx on public.care_events(user_id);
create index care_events_gear_id_idx on public.care_events(gear_id);

alter table public.resorts enable row level security;
alter table public.gear enable row level security;
alter table public.ride_days enable row level security;
alter table public.ride_day_gear enable row level security;
alter table public.care_events enable row level security;

create policy "Resorts are readable by signed-in users" on public.resorts
  for select to authenticated using (true);

create policy "Own gear" on public.gear
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "Own ride days" on public.ride_days
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "Own care events" on public.care_events
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.gear g where g.id = gear_id and g.user_id = (select auth.uid()))
  );

create policy "Own ride day gear" on public.ride_day_gear
  for all to authenticated
  using (exists (select 1 from public.ride_days r where r.id = ride_day_id and r.user_id = (select auth.uid())))
  with check (
    exists (select 1 from public.ride_days r where r.id = ride_day_id and r.user_id = (select auth.uid()))
    and exists (select 1 from public.gear g where g.id = gear_id and g.user_id = (select auth.uid()))
  );

insert into public.resorts (id, name, region) values
  ('snowshoe','Snowshoe Mountain','WV'),
  ('beech','Beech Mountain','NC'),
  ('sugar','Sugar Mountain','NC'),
  ('wintergreen','Wintergreen','VA'),
  ('killington','Killington','VT');

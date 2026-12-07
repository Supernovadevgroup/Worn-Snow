alter type public.gear_type add value if not exists 'helmet';
alter type public.conditions add value if not exists 'slush';

alter table public.gear
  add column model_year smallint check (model_year between 1980 and 2100),
  add column waist text,
  add column flex smallint check (flex between 1 and 10),
  add column profile text,
  add column notes text;

alter table public.ride_days
  add column notes text;

insert into public.resorts (id, name, region) values
  ('breckenridge','Breckenridge','CO')
on conflict (id) do nothing;

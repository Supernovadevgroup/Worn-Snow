-- Public waitlist. Anyone (anon key) can add an email; nobody can read the list through the API.
create table public.waitlist (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  home_mountain text,
  source text,
  created_at timestamptz not null default now(),
  constraint waitlist_email_format check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(email) <= 254),
  constraint waitlist_mountain_length check (home_mountain is null or char_length(home_mountain) <= 80),
  constraint waitlist_source_length check (source is null or char_length(source) <= 80)
);

create unique index waitlist_email_unique on public.waitlist (lower(email));

alter table public.waitlist enable row level security;

create policy "Anyone can join the waitlist" on public.waitlist
  for insert to anon, authenticated
  with check (true);

-- No select/update/delete policies: the list is only readable from the dashboard or with the service role.
revoke select, update, delete on public.waitlist from anon, authenticated;

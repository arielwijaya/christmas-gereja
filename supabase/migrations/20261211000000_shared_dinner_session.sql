create table if not exists public.christmas_dinner_sessions (
  id text primary key check (id = 'main'),
  state jsonb not null,
  revision integer not null default 0 check (revision >= 0),
  updated_at timestamptz not null default now()
);

create table if not exists public.christmas_dinner_admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);

create or replace function public.is_christmas_dinner_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.christmas_dinner_admins
    where user_id = (select auth.uid())
  );
$$;

create or replace function public.set_christmas_dinner_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_christmas_dinner_updated_at
  on public.christmas_dinner_sessions;
create trigger set_christmas_dinner_updated_at
  before update on public.christmas_dinner_sessions
  for each row execute function public.set_christmas_dinner_updated_at();

alter table public.christmas_dinner_sessions enable row level security;
alter table public.christmas_dinner_admins enable row level security;

drop policy if exists "Anyone can read the shared dinner session"
  on public.christmas_dinner_sessions;
create policy "Anyone can read the shared dinner session"
  on public.christmas_dinner_sessions
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Admins can update the shared dinner session"
  on public.christmas_dinner_sessions;
create policy "Admins can update the shared dinner session"
  on public.christmas_dinner_sessions
  for update
  to authenticated
  using ((select public.is_christmas_dinner_admin()))
  with check ((select public.is_christmas_dinner_admin()));

revoke all on table public.christmas_dinner_sessions from anon, authenticated;
grant select on table public.christmas_dinner_sessions to anon, authenticated;
grant update (state, revision)
  on table public.christmas_dinner_sessions to authenticated;

revoke all on table public.christmas_dinner_admins from anon, authenticated;
revoke all on function public.is_christmas_dinner_admin() from public;
grant execute on function public.is_christmas_dinner_admin() to authenticated;

insert into public.christmas_dinner_sessions (id, state)
values (
  'main',
  '{
    "selectedGuest": null,
    "currentQuestionId": null,
    "guests": [
      "Brenda Fiona Hitipeuw",
      "Ferdina Simamora",
      "Janice Harlina",
      "Rebecca Bennett",
      "Nikita Lee",
      "Yoan Destriana",
      "Jonas Mulia Chandra",
      "Yoshie Augestya",
      "Jemimah Damara Putri",
      "Freddy Evan",
      "Lionita Chyntia",
      "Ariel Giordan Wijaya",
      "Aprilia Marcella",
      "Leonard Max Toshiro"
    ],
    "prizeNumbers": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14],
    "usedQuestionIds": [],
    "usedPrizeNumbers": [],
    "completedGuests": {},
    "noRepeat": true
  }'::jsonb
)
on conflict (id) do nothing;

do $$
begin
  if exists (
    select 1 from pg_publication where pubname = 'supabase_realtime'
  ) and not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'christmas_dinner_sessions'
  ) then
    alter publication supabase_realtime
      add table public.christmas_dinner_sessions;
  end if;
end;
$$;

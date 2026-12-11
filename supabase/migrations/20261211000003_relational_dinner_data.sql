create table if not exists public.christmas_dinner_guests (
  name text primary key check (length(btrim(name)) between 1 and 80),
  sort_order integer not null check (sort_order > 0)
);

create table if not exists public.christmas_dinner_prize_numbers (
  number integer primary key check (number > 0),
  sort_order integer not null check (sort_order > 0)
);

create table if not exists public.christmas_dinner_used_questions (
  question_id integer primary key,
  position integer not null check (position > 0)
);

create table if not exists public.christmas_dinner_used_prizes (
  number integer primary key,
  position integer not null check (position > 0)
);

create table if not exists public.christmas_dinner_completed_guests (
  guest_name text primary key
    references public.christmas_dinner_guests (name)
    on update cascade
    on delete cascade,
  question_id integer not null,
  question_text text,
  prize_number integer not null,
  history_position integer not null check (history_position > 0)
);

alter table public.christmas_dinner_sessions
  add column if not exists selected_guest text,
  add column if not exists current_question_id integer;

alter table public.christmas_dinner_guests enable row level security;
alter table public.christmas_dinner_prize_numbers enable row level security;
alter table public.christmas_dinner_used_questions enable row level security;
alter table public.christmas_dinner_used_prizes enable row level security;
alter table public.christmas_dinner_completed_guests enable row level security;

create or replace function public.sync_christmas_dinner_relations(p_state jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_state is null or jsonb_typeof(p_state) <> 'object' then
    raise exception 'Dinner session state must be a JSON object.';
  end if;

  if jsonb_typeof(coalesce(p_state -> 'guests', '[]'::jsonb)) <> 'array'
    or jsonb_typeof(coalesce(p_state -> 'prizeNumbers', '[]'::jsonb)) <> 'array'
    or jsonb_typeof(coalesce(p_state -> 'usedQuestionIds', '[]'::jsonb)) <> 'array'
    or jsonb_typeof(coalesce(p_state -> 'usedPrizeNumbers', '[]'::jsonb)) <> 'array'
    or jsonb_typeof(coalesce(p_state -> 'completedGuests', '{}'::jsonb)) <> 'object'
  then
    raise exception 'Dinner session state has an invalid data shape.';
  end if;

  delete from public.christmas_dinner_completed_guests where true;
  delete from public.christmas_dinner_used_questions where true;
  delete from public.christmas_dinner_used_prizes where true;

  delete from public.christmas_dinner_guests as existing
  where not exists (
    select 1
    from jsonb_array_elements_text(coalesce(p_state -> 'guests', '[]'::jsonb))
      as incoming(name)
    where incoming.name = existing.name
  );

  delete from public.christmas_dinner_prize_numbers as existing
  where not exists (
    select 1
    from jsonb_array_elements_text(coalesce(p_state -> 'prizeNumbers', '[]'::jsonb))
      as incoming(number)
    where incoming.number::integer = existing.number
  );

  insert into public.christmas_dinner_guests (name, sort_order)
  select incoming.name, incoming.position::integer
  from jsonb_array_elements_text(coalesce(p_state -> 'guests', '[]'::jsonb))
    with ordinality as incoming(name, position)
  on conflict (name) do update
  set sort_order = excluded.sort_order;

  insert into public.christmas_dinner_prize_numbers (number, sort_order)
  select incoming.number::integer, incoming.position::integer
  from jsonb_array_elements_text(coalesce(p_state -> 'prizeNumbers', '[]'::jsonb))
    with ordinality as incoming(number, position)
  on conflict (number) do update
  set sort_order = excluded.sort_order;

  insert into public.christmas_dinner_used_questions (question_id, position)
  select incoming.question_id::integer, incoming.position::integer
  from jsonb_array_elements_text(coalesce(p_state -> 'usedQuestionIds', '[]'::jsonb))
    with ordinality as incoming(question_id, position)
  on conflict (question_id) do update
  set position = excluded.position;

  insert into public.christmas_dinner_used_prizes (number, position)
  select incoming.number::integer, incoming.position::integer
  from jsonb_array_elements_text(coalesce(p_state -> 'usedPrizeNumbers', '[]'::jsonb))
    with ordinality as incoming(number, position)
  on conflict (number) do update
  set position = excluded.position;

  insert into public.christmas_dinner_completed_guests (
    guest_name,
    question_id,
    question_text,
    prize_number,
    history_position
  )
  select
    completion.guest_name,
    (completion.details ->> 'questionId')::integer,
    completion.details ->> 'questionText',
    (completion.details ->> 'prizeNumber')::integer,
    completion.position::integer
  from jsonb_each(coalesce(p_state -> 'completedGuests', '{}'::jsonb))
    with ordinality as completion(guest_name, details, position);
end;
$$;

revoke all on function public.sync_christmas_dinner_relations(jsonb) from public;

select public.sync_christmas_dinner_relations(session.state)
from public.christmas_dinner_sessions as session
where session.id = 'main';

update public.christmas_dinner_sessions as session
set
  selected_guest = nullif(session.state ->> 'selectedGuest', ''),
  current_question_id = nullif(session.state ->> 'currentQuestionId', '')::integer;

create or replace function public.render_christmas_dinner_state()
returns jsonb
language sql
volatile
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'selectedGuest',
    case
      when exists (
        select 1
        from public.christmas_dinner_guests as guest
        where guest.name = session.selected_guest
      ) then session.selected_guest
      else null
    end,
    'currentQuestionId', session.current_question_id,
    'guests',
    coalesce(
      (
        select jsonb_agg(guest.name order by guest.sort_order, guest.name)
        from public.christmas_dinner_guests as guest
      ),
      '[]'::jsonb
    ),
    'prizeNumbers',
    coalesce(
      (
        select jsonb_agg(prize.number order by prize.number)
        from public.christmas_dinner_prize_numbers as prize
      ),
      '[]'::jsonb
    ),
    'usedQuestionIds',
    coalesce(
      (
        select jsonb_agg(question.question_id order by question.position)
        from public.christmas_dinner_used_questions as question
      ),
      '[]'::jsonb
    ),
    'usedPrizeNumbers',
    coalesce(
      (
        select jsonb_agg(prize.number order by prize.position)
        from public.christmas_dinner_used_prizes as prize
      ),
      '[]'::jsonb
    ),
    'completedGuests',
    coalesce(
      (
        select jsonb_object_agg(
          completion.guest_name,
          jsonb_build_object(
            'questionId', completion.question_id,
            'questionText', completion.question_text,
            'prizeNumber', completion.prize_number
          )
          order by completion.history_position
        )
        from public.christmas_dinner_completed_guests as completion
      ),
      '{}'::jsonb
    )
  )
  from public.christmas_dinner_sessions as session
  where session.id = 'main';
$$;

revoke all on function public.render_christmas_dinner_state() from public;

create or replace function public.set_christmas_dinner_metadata()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.selected_guest = nullif(new.state ->> 'selectedGuest', '');
  new.current_question_id =
    nullif(new.state ->> 'currentQuestionId', '')::integer;
  return new;
end;
$$;

create or replace function public.preserve_selected_guest_rename()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.name is distinct from new.name then
    update public.christmas_dinner_sessions
    set selected_guest = new.name
    where id = 'main' and selected_guest = old.name;
  end if;
  return new;
end;
$$;

create or replace function public.sync_christmas_dinner_state_to_relations()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if current_setting('app.syncing_christmas_dinner', true) = 'true' then
    return new;
  end if;

  perform set_config('app.syncing_christmas_dinner', 'true', true);
  perform public.sync_christmas_dinner_relations(new.state);
  perform set_config('app.syncing_christmas_dinner', 'false', true);
  return new;
end;
$$;

create or replace function public.refresh_christmas_dinner_snapshot()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  rendered_state jsonb;
begin
  if current_setting('app.syncing_christmas_dinner', true) = 'true' then
    if tg_op = 'DELETE' then
      return old;
    end if;
    return new;
  end if;

  perform set_config('app.syncing_christmas_dinner', 'true', true);

  if tg_table_name = 'christmas_dinner_guests' then
    if tg_op = 'UPDATE' then
      if old.name is distinct from new.name then
        update public.christmas_dinner_sessions
        set selected_guest = new.name
        where id = 'main' and selected_guest = old.name;
      end if;
    elsif tg_op = 'DELETE' then
      update public.christmas_dinner_sessions
      set selected_guest = null
      where id = 'main' and selected_guest = old.name;
    end if;
  end if;

  rendered_state := public.render_christmas_dinner_state();
  update public.christmas_dinner_sessions
  set
    state = rendered_state,
    selected_guest = rendered_state ->> 'selectedGuest',
    current_question_id = nullif(rendered_state ->> 'currentQuestionId', '')::integer,
    revision = revision + 1
  where id = 'main';

  perform set_config('app.syncing_christmas_dinner', 'false', true);
  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

revoke all on function public.set_christmas_dinner_metadata() from public;
revoke all on function public.preserve_selected_guest_rename() from public;
revoke all on function public.sync_christmas_dinner_state_to_relations() from public;
revoke all on function public.refresh_christmas_dinner_snapshot() from public;

drop trigger if exists insert_christmas_dinner_metadata
  on public.christmas_dinner_sessions;
create trigger insert_christmas_dinner_metadata
  before insert on public.christmas_dinner_sessions
  for each row execute function public.set_christmas_dinner_metadata();

drop trigger if exists update_christmas_dinner_metadata
  on public.christmas_dinner_sessions;
create trigger update_christmas_dinner_metadata
  before update of state on public.christmas_dinner_sessions
  for each row execute function public.set_christmas_dinner_metadata();

drop trigger if exists preserve_selected_guest_rename
  on public.christmas_dinner_guests;
create trigger preserve_selected_guest_rename
  before update of name on public.christmas_dinner_guests
  for each row execute function public.preserve_selected_guest_rename();

drop trigger if exists sync_christmas_dinner_state_to_relations
  on public.christmas_dinner_sessions;
create trigger sync_christmas_dinner_state_to_relations
  after update of state on public.christmas_dinner_sessions
  for each row execute function public.sync_christmas_dinner_state_to_relations();

drop trigger if exists refresh_christmas_dinner_guests_snapshot
  on public.christmas_dinner_guests;
create trigger refresh_christmas_dinner_guests_snapshot
  after insert or update or delete on public.christmas_dinner_guests
  for each row execute function public.refresh_christmas_dinner_snapshot();

drop trigger if exists refresh_christmas_dinner_prizes_snapshot
  on public.christmas_dinner_prize_numbers;
create trigger refresh_christmas_dinner_prizes_snapshot
  after insert or update or delete on public.christmas_dinner_prize_numbers
  for each row execute function public.refresh_christmas_dinner_snapshot();

drop trigger if exists refresh_christmas_dinner_used_questions_snapshot
  on public.christmas_dinner_used_questions;
create trigger refresh_christmas_dinner_used_questions_snapshot
  after insert or update or delete on public.christmas_dinner_used_questions
  for each row execute function public.refresh_christmas_dinner_snapshot();

drop trigger if exists refresh_christmas_dinner_used_prizes_snapshot
  on public.christmas_dinner_used_prizes;
create trigger refresh_christmas_dinner_used_prizes_snapshot
  after insert or update or delete on public.christmas_dinner_used_prizes
  for each row execute function public.refresh_christmas_dinner_snapshot();

drop trigger if exists refresh_christmas_dinner_completed_guests_snapshot
  on public.christmas_dinner_completed_guests;
create trigger refresh_christmas_dinner_completed_guests_snapshot
  after insert or update or delete on public.christmas_dinner_completed_guests
  for each row execute function public.refresh_christmas_dinner_snapshot();

update public.christmas_dinner_sessions
set
  state = public.render_christmas_dinner_state(),
  selected_guest = public.render_christmas_dinner_state() ->> 'selectedGuest',
  current_question_id =
    nullif(public.render_christmas_dinner_state() ->> 'currentQuestionId', '')::integer
where id = 'main';

create or replace function public.ensure_christmas_dinner_session()
returns table (state jsonb, revision integer)
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.christmas_dinner_sessions (id, state)
  values (
    'main',
    jsonb_build_object(
      'selectedGuest', null,
      'currentQuestionId', null,
      'guests', '[]'::jsonb,
      'prizeNumbers', '[]'::jsonb,
      'usedQuestionIds', '[]'::jsonb,
      'usedPrizeNumbers', '[]'::jsonb,
      'completedGuests', '{}'::jsonb
    )
  )
  on conflict (id) do nothing;

  return query
  select public.render_christmas_dinner_state(), session.revision
  from public.christmas_dinner_sessions as session
  where session.id = 'main';
end;
$$;

create or replace function public.save_christmas_dinner_session(
  p_state jsonb,
  p_expected_revision integer
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_revision integer;
begin
  if not coalesce(public.is_christmas_dinner_admin(), false) then
    raise exception 'Admin access is required to update the dinner session.'
      using errcode = '42501';
  end if;

  select session.revision
  into current_revision
  from public.christmas_dinner_sessions as session
  where session.id = 'main'
  for update;

  if not found or current_revision <> p_expected_revision then
    return null;
  end if;

  perform set_config('app.syncing_christmas_dinner', 'true', true);
  perform public.sync_christmas_dinner_relations(p_state);

  update public.christmas_dinner_sessions
  set
    state = p_state,
    selected_guest = nullif(p_state ->> 'selectedGuest', ''),
    current_question_id = nullif(p_state ->> 'currentQuestionId', '')::integer,
    revision = current_revision + 1
  where id = 'main';

  perform set_config('app.syncing_christmas_dinner', 'false', true);
  return current_revision + 1;
end;
$$;

revoke all on function public.ensure_christmas_dinner_session() from public;
revoke all on function public.save_christmas_dinner_session(jsonb, integer)
  from public, anon, authenticated;
grant execute on function public.ensure_christmas_dinner_session()
  to anon, authenticated;
grant execute on function public.save_christmas_dinner_session(jsonb, integer)
  to authenticated;

revoke all on table
  public.christmas_dinner_guests,
  public.christmas_dinner_prize_numbers,
  public.christmas_dinner_used_questions,
  public.christmas_dinner_used_prizes,
  public.christmas_dinner_completed_guests
  from anon, authenticated;
grant select on table
  public.christmas_dinner_guests,
  public.christmas_dinner_prize_numbers,
  public.christmas_dinner_used_questions,
  public.christmas_dinner_used_prizes,
  public.christmas_dinner_completed_guests
  to anon, authenticated;
grant insert, update, delete on table
  public.christmas_dinner_guests,
  public.christmas_dinner_prize_numbers,
  public.christmas_dinner_used_questions,
  public.christmas_dinner_used_prizes,
  public.christmas_dinner_completed_guests
  to authenticated;

drop policy if exists "Anyone can read dinner guests"
  on public.christmas_dinner_guests;
create policy "Anyone can read dinner guests"
  on public.christmas_dinner_guests
  for select to anon, authenticated
  using (true);

drop policy if exists "Admins can manage dinner guests"
  on public.christmas_dinner_guests;
create policy "Admins can manage dinner guests"
  on public.christmas_dinner_guests
  for all to authenticated
  using ((select public.is_christmas_dinner_admin()))
  with check ((select public.is_christmas_dinner_admin()));

drop policy if exists "Anyone can read dinner prizes"
  on public.christmas_dinner_prize_numbers;
create policy "Anyone can read dinner prizes"
  on public.christmas_dinner_prize_numbers
  for select to anon, authenticated
  using (true);

drop policy if exists "Admins can manage dinner prizes"
  on public.christmas_dinner_prize_numbers;
create policy "Admins can manage dinner prizes"
  on public.christmas_dinner_prize_numbers
  for all to authenticated
  using ((select public.is_christmas_dinner_admin()))
  with check ((select public.is_christmas_dinner_admin()));

drop policy if exists "Anyone can read used dinner questions"
  on public.christmas_dinner_used_questions;
create policy "Anyone can read used dinner questions"
  on public.christmas_dinner_used_questions
  for select to anon, authenticated
  using (true);

drop policy if exists "Admins can manage used dinner questions"
  on public.christmas_dinner_used_questions;
create policy "Admins can manage used dinner questions"
  on public.christmas_dinner_used_questions
  for all to authenticated
  using ((select public.is_christmas_dinner_admin()))
  with check ((select public.is_christmas_dinner_admin()));

drop policy if exists "Anyone can read used dinner prizes"
  on public.christmas_dinner_used_prizes;
create policy "Anyone can read used dinner prizes"
  on public.christmas_dinner_used_prizes
  for select to anon, authenticated
  using (true);

drop policy if exists "Admins can manage used dinner prizes"
  on public.christmas_dinner_used_prizes;
create policy "Admins can manage used dinner prizes"
  on public.christmas_dinner_used_prizes
  for all to authenticated
  using ((select public.is_christmas_dinner_admin()))
  with check ((select public.is_christmas_dinner_admin()));

drop policy if exists "Anyone can read completed dinner guests"
  on public.christmas_dinner_completed_guests;
create policy "Anyone can read completed dinner guests"
  on public.christmas_dinner_completed_guests
  for select to anon, authenticated
  using (true);

drop policy if exists "Admins can manage completed dinner guests"
  on public.christmas_dinner_completed_guests;
create policy "Admins can manage completed dinner guests"
  on public.christmas_dinner_completed_guests
  for all to authenticated
  using ((select public.is_christmas_dinner_admin()))
  with check ((select public.is_christmas_dinner_admin()));

notify pgrst, 'reload schema';

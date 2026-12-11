create or replace function public.perform_christmas_dinner_guest_action(
  p_action text,
  p_guest text,
  p_question_id integer,
  p_question_text text,
  p_prize_number integer,
  p_expected_revision integer
)
returns table (state jsonb, revision integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  session_row public.christmas_dinner_sessions%rowtype;
  current_revision integer;
  next_question_id integer;
  used_question_count integer;
  prize_count integer;
  used_prize_count integer;
  history_position integer;
  rendered_state jsonb;
begin
  if p_action is null
    or p_action not in ('select_guest', 'draw_question', 'complete_turn')
  then
    raise exception 'This dinner action is not supported.'
      using errcode = '42501';
  end if;

  select session.*
  into session_row
  from public.christmas_dinner_sessions as session
  where session.id = 'main'
  for update;

  if not found
    or session_row.revision is distinct from p_expected_revision
  then
    return;
  end if;

  current_revision := session_row.revision;

  if p_action = 'select_guest' then
    if p_guest is null then
      raise exception 'A guest name is required.';
    end if;
    if not exists (
      select 1 from public.christmas_dinner_guests where name = p_guest
    ) then
      raise exception 'The selected guest does not exist.';
    end if;

    select completion.question_id
    into next_question_id
    from public.christmas_dinner_completed_guests as completion
    where completion.guest_name = p_guest;
    if not found then
      next_question_id := null;
    end if;

    perform set_config('app.syncing_christmas_dinner', 'true', true);
    update public.christmas_dinner_sessions
    set selected_guest = p_guest,
        current_question_id = next_question_id
    where id = 'main';
  elsif p_action = 'draw_question' then
    if p_guest is null or p_guest is distinct from session_row.selected_guest then
      return;
    end if;
    if p_question_id is null or p_question_id not between 1 and 14 then
      raise exception 'The selected question is invalid.';
    end if;

    select count(*)
    into used_question_count
    from public.christmas_dinner_used_questions;

    if used_question_count >= 14 then
      perform set_config('app.syncing_christmas_dinner', 'true', true);
      delete from public.christmas_dinner_used_questions where true;
      used_question_count := 0;
    elsif exists (
      select 1
      from public.christmas_dinner_used_questions
      where question_id = p_question_id
    ) then
      return;
    else
      perform set_config('app.syncing_christmas_dinner', 'true', true);
    end if;

    insert into public.christmas_dinner_used_questions (question_id, position)
    values (p_question_id, used_question_count + 1);

    update public.christmas_dinner_sessions
    set current_question_id = p_question_id
    where id = 'main';
  elsif p_action = 'complete_turn' then
    if p_guest is null
      or p_guest is distinct from session_row.selected_guest
      or p_question_id is null
      or p_question_id is distinct from session_row.current_question_id
    then
      return;
    end if;
    if p_question_text is null
      or length(btrim(p_question_text)) = 0
      or length(p_question_text) > 500
    then
      raise exception 'A valid question text is required.';
    end if;
    if p_prize_number is null or not exists (
      select 1
      from public.christmas_dinner_prize_numbers
      where number = p_prize_number
    ) then
      raise exception 'The selected prize number does not exist.';
    end if;

    select count(*)
    into prize_count
    from public.christmas_dinner_prize_numbers;
    select count(*)
    into used_prize_count
    from public.christmas_dinner_used_prizes;

    if prize_count = 0 then
      raise exception 'No prize numbers are configured.';
    end if;
    if used_prize_count < prize_count and exists (
      select 1
      from public.christmas_dinner_used_prizes
      where number = p_prize_number
    ) then
      return;
    end if;

    perform set_config('app.syncing_christmas_dinner', 'true', true);

    if not exists (
      select 1
      from public.christmas_dinner_used_prizes
      where number = p_prize_number
    ) then
      insert into public.christmas_dinner_used_prizes (number, position)
      values (p_prize_number, used_prize_count + 1);
    end if;

    select coalesce(max(completion.history_position), 0) + 1
    into history_position
    from public.christmas_dinner_completed_guests as completion;

    insert into public.christmas_dinner_completed_guests (
      guest_name,
      question_id,
      question_text,
      prize_number,
      history_position
    )
    values (
      p_guest,
      p_question_id,
      p_question_text,
      p_prize_number,
      history_position
    )
    on conflict (guest_name) do update
    set
      question_id = excluded.question_id,
      question_text = excluded.question_text,
      prize_number = excluded.prize_number,
      history_position = excluded.history_position;
  end if;

  rendered_state := public.render_christmas_dinner_state();
  update public.christmas_dinner_sessions
  set
    state = rendered_state,
    selected_guest = rendered_state ->> 'selectedGuest',
    current_question_id =
      nullif(rendered_state ->> 'currentQuestionId', '')::integer,
    revision = current_revision + 1
  where id = 'main';

  perform set_config('app.syncing_christmas_dinner', 'false', true);

  return query
  select rendered_state, current_revision + 1;
end;
$$;

revoke all on function public.perform_christmas_dinner_guest_action(
  text, text, integer, text, integer, integer
) from public, anon, authenticated;
grant execute on function public.perform_christmas_dinner_guest_action(
  text, text, integer, text, integer, integer
) to anon, authenticated;

notify pgrst, 'reload schema';

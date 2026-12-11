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

notify pgrst, 'reload schema';

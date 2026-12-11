alter function public.perform_christmas_dinner_guest_action(
  text, text, integer, text, integer, integer
) rename to perform_christmas_dinner_internal_action;

revoke all on function public.perform_christmas_dinner_internal_action(
  text, text, integer, text, integer, integer
) from public, anon, authenticated;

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
begin
  if p_action is null or p_action not in ('select_guest', 'complete_turn') then
    raise exception 'This action is reserved for dinner administrators.'
      using errcode = '42501';
  end if;

  return query
  select *
  from public.perform_christmas_dinner_internal_action(
    p_action,
    p_guest,
    p_question_id,
    p_question_text,
    p_prize_number,
    p_expected_revision
  );
end;
$$;

create or replace function public.draw_christmas_dinner_admin_question(
  p_guest text,
  p_question_id integer,
  p_expected_revision integer
)
returns table (state jsonb, revision integer)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not coalesce(public.is_christmas_dinner_admin(), false) then
    raise exception 'Admin access is required to draw a question.'
      using errcode = '42501';
  end if;

  return query
  select *
  from public.perform_christmas_dinner_internal_action(
    'draw_question',
    p_guest,
    p_question_id,
    null,
    null,
    p_expected_revision
  );
end;
$$;

revoke all on function public.perform_christmas_dinner_guest_action(
  text, text, integer, text, integer, integer
) from public, anon, authenticated;
grant execute on function public.perform_christmas_dinner_guest_action(
  text, text, integer, text, integer, integer
) to anon, authenticated;

revoke all on function public.draw_christmas_dinner_admin_question(
  text, integer, integer
) from public, anon, authenticated;
grant execute on function public.draw_christmas_dinner_admin_question(
  text, integer, integer
) to authenticated;

notify pgrst, 'reload schema';

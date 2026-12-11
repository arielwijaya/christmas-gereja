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
  if p_action is null
    or p_action not in ('select_guest', 'draw_question', 'complete_turn')
  then
    raise exception 'This dinner action is not supported.'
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

notify pgrst, 'reload schema';

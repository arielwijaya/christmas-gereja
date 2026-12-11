create or replace function public.reset_christmas_dinner_session(
  p_expected_revision integer
)
returns table (state jsonb, revision integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_revision integer;
  reset_state jsonb;
begin
  if not coalesce(public.is_christmas_dinner_admin(), false) then
    raise exception 'Admin access is required to reset the dinner session.'
      using errcode = '42501';
  end if;

  select session.revision
  into current_revision
  from public.christmas_dinner_sessions as session
  where session.id = 'main'
  for update;

  if not found or current_revision is distinct from p_expected_revision then
    return;
  end if;

  perform set_config('app.syncing_christmas_dinner', 'true', true);

  delete from public.christmas_dinner_completed_guests where true;
  delete from public.christmas_dinner_used_questions where true;
  delete from public.christmas_dinner_used_prizes where true;

  update public.christmas_dinner_sessions
  set selected_guest = null,
      current_question_id = null
  where id = 'main';

  reset_state := public.render_christmas_dinner_state();

  update public.christmas_dinner_sessions
  set
    state = reset_state,
    selected_guest = null,
    current_question_id = null,
    revision = current_revision + 1
  where id = 'main';

  perform set_config('app.syncing_christmas_dinner', 'false', true);

  return query
  select reset_state, current_revision + 1;
end;
$$;

revoke all on function public.reset_christmas_dinner_session(integer)
  from public, anon, authenticated;
grant execute on function public.reset_christmas_dinner_session(integer)
  to authenticated;

notify pgrst, 'reload schema';

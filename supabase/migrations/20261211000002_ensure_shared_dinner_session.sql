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
  select s.state, s.revision
  from public.christmas_dinner_sessions as s
  where s.id = 'main';
end;
$$;

revoke all on function public.ensure_christmas_dinner_session() from public;
grant execute on function public.ensure_christmas_dinner_session()
  to anon, authenticated;

notify pgrst, 'reload schema';

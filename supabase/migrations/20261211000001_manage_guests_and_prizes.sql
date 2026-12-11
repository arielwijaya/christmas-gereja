insert into public.christmas_dinner_sessions (id, state)
values (
  'main',
  '{
    "selectedGuest": null,
    "currentQuestionId": null,
    "guests": [],
    "prizeNumbers": [],
    "usedQuestionIds": [],
    "usedPrizeNumbers": [],
    "completedGuests": {}
  }'::jsonb
)
on conflict (id) do nothing;

update public.christmas_dinner_sessions
set
  state = state || jsonb_build_object(
    'guests',
    coalesce(
      state -> 'guests',
      '[]'::jsonb
    ),
    'prizeNumbers',
    coalesce(
      state -> 'prizeNumbers',
      '[]'::jsonb
    )
  ),
  revision = revision + 1
where id = 'main'
  and (not (state ? 'guests') or not (state ? 'prizeNumbers'));

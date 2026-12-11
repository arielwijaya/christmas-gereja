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
      '[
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
      ]'::jsonb
    ),
    'prizeNumbers',
    coalesce(
      state -> 'prizeNumbers',
      '[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]'::jsonb
    )
  ),
  revision = revision + 1
where id = 'main'
  and (not (state ? 'guests') or not (state ? 'prizeNumbers'));

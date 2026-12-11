insert into public.christmas_dinner_guests (name, sort_order)
values
  ('Brenda Fiona Hitipeuw', 1),
  ('Ferdina Simamora', 2),
  ('Janice Harlina', 3),
  ('Rebecca Bennett', 4),
  ('Nikita Lee', 5),
  ('Yoan Destriana', 6),
  ('Jonas Mulia Chandra', 7),
  ('Yoshie Augestya', 8),
  ('Jemimah Damara Putri', 9),
  ('Freddy Evan', 10),
  ('Lionita Chyntia', 11),
  ('Ariel Giordan Wijaya', 12),
  ('Aprilia Marcella', 13),
  ('Leonard Max Toshiro', 14)
on conflict (name) do nothing;

insert into public.christmas_dinner_prize_numbers (number, sort_order)
select number, number
from generate_series(1, 14) as prizes(number)
on conflict (number) do nothing;

notify pgrst, 'reload schema';

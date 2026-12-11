# Christmas Dinner Party

React app for the Christmas Dinner question cards and prize draw.

## Development

```sh
npm install
npm run dev
```

Without Supabase environment variables, the app uses local storage for local
development. To use the shared session, copy `.env.example` to `.env.local` and
set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` from your Supabase
project. The old `VITE_SUPABASE_ANON_KEY` variable is still accepted for
backwards compatibility. Only a public publishable/anon key belongs in frontend
variables; never use a secret/service-role key here.

## Supabase setup

1. Create a Supabase project and run the SQL files in order in the SQL Editor:
   `supabase/migrations/20261211000000_shared_dinner_session.sql`, then
   `supabase/migrations/20261211000001_manage_guests_and_prizes.sql`, then
   `supabase/migrations/20261211000002_ensure_shared_dinner_session.sql`, then
   `supabase/migrations/20261211000003_relational_dinner_data.sql`, then
   `supabase/migrations/20261211000004_fix_reset_delete_guard.sql`, then
   `supabase/migrations/20261211000005_restore_guest_and_prize_list.sql`, then
   `supabase/migrations/20261211000006_atomic_reset_dinner_session.sql`, then
   `supabase/migrations/20261211000007_guest_session_actions.sql`, then
   `supabase/migrations/20261211000008_admin_question_draw.sql`, then
   `supabase/migrations/20261211000009_guest_question_draw.sql`, then
   `supabase/migrations/20261211000010_fix_guest_action_rpc.sql`. The
   first four migrations do not seed participants or prize numbers. The third
   safely recreates an empty session if its row is missing; if the row and its
   history were deleted, it cannot recover that deleted history. The fourth
   copies the existing session into relational tables without replacing its
   data. The fifth fixes reset synchronization to comply with Supabase's
   requirement for explicit `WHERE` clauses on deletes. The sixth restores the
   14-person list from the earlier project version and prize numbers 1–14,
   adding only records that are not already present. The seventh gives reset a
   dedicated transaction that clears draw history while preserving managed
   lists and updates the session snapshot. The eighth adds a restricted,
   revision-checked RPC for guest selection and prize draws. The ninth ensures
   that question draws use a restricted RPC. The tenth allows guests to draw
   questions through that RPC while keeping random-name selection and session
   management admin-only; it also hides the question button after a guest's
   turn is complete. The eleventh makes the guest-action RPC self-contained so
   it does not depend on a function rename from the ninth migration. If the
   first four migrations were already applied, run migrations five through
   eleven in order. If the first five were applied, run migrations six
   through eleven. If the first six were applied, run migrations seven
   through eleven. If the first seven were applied, run migrations eight
   through eleven. If the first eight were applied, run migrations nine
   through eleven. If the first nine were applied, run migrations ten and
   eleven. If the first ten were applied, run only the eleventh migration.
2. Create an admin user in **Authentication → Users** using email/password.
3. Add that user's UUID to the admin allowlist in the SQL Editor:

   ```sql
   insert into public.christmas_dinner_admins (user_id)
   select id
   from auth.users
   where email = 'admin@example.com'
   on conflict (user_id) do nothing;
   ```

4. Set the Supabase project's **Site URL** and allowed redirect URLs for your
   local development URL and deployed Vercel domain.
5. In Vercel, add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` for every
   deployment environment, then redeploy.

Visitors can read the shared session and receive realtime updates. Guests can
select a participant, draw a question, and complete a turn through restricted
database RPCs. Only users listed in `christmas_dinner_admins` can choose a
random participant, manage participants or prize numbers, and reset the
session. The question button is hidden after a guest's turn is complete. Guest
actions and admin updates use database revision checks so simultaneous
activity does not silently overwrite newer state. Direct writes to the shared
tables remain restricted. The app does not need or use a service-role key.

Admins can add, rename, and remove participants, and add, edit, or remove
unused prize numbers from **Kelola Peserta & Hadiah**. Guest selection,
question rotation, and completion history are written through restricted RPCs
and broadcast through realtime; direct table writes remain admin-only.
The Supabase tables `christmas_dinner_guests`,
`christmas_dinner_prize_numbers`, `christmas_dinner_used_questions`,
`christmas_dinner_used_prizes`, and `christmas_dinner_completed_guests` store
those records relationally. `christmas_dinner_sessions.state` remains a
maintained compatibility snapshot; database functions keep it synchronized.
Questions remain in `src/features/dinner-party/data.js`: each question appears
once per rotation, and the next draw starts a fresh rotation after every
question has appeared. Resetting the session clears draw/history state but
keeps the managed lists. The **Reset Sesi** action in the **Fitur Admin**
dropdown requires confirmation, clears completed draws and used-question/prize
records from Supabase, and preserves participants and prize numbers. It uses a
revision-checked database RPC and updates the UI only after the operation
succeeds. Conflicts load the latest shared session instead of leaving an
unsaved reset visible.

The admin sign-in entry is not linked from the public page. Open `/manage`
directly to sign in. This hidden entry is only a UI choice, not a security
boundary; Supabase Auth and RLS enforce who can change shared data.

## Production security checklist

- Disable public sign-ups in Supabase Auth; create admin accounts yourself and
  add only their user IDs to `christmas_dinner_admins`.
- Use a unique, strong admin password and enable MFA for admin accounts when
  available. Restrict Auth redirect URLs to the actual local and production
  origins.
- Keep `.env` and all private credentials out of source control. The Vite
  Supabase URL and publishable/anon key are public browser config; never expose
  a secret/service-role key. Rotate any credential that may have been published.
- `vercel.json` applies a production Content Security Policy and browser
  security headers. The policy permits Google Fonts and the standard
  `*.supabase.co` project endpoints; update it deliberately if those services
  or domains change.
- Run `npm audit` regularly and update dependencies after reviewing release
  notes. No security checklist can guarantee protection from every present or
  future attack.

## Validation

```sh
npm run build
npm run lint
npm test
```

When Supabase is configured, the session is shared and synchronized in realtime.
Otherwise, it is saved in browser local storage. Smooth scrolling is provided by
Lenis and driven by the GSAP ticker. Confetti is loaded only when a prize is
drawn.

Session rules live in the `DinnerPartySession` model, browser persistence is
handled by `DinnerPartyRepository`, and React state/timers are coordinated by
`useDinnerParty`. Shared UI pieces are exported from the dinner-party
`components.jsx` module.

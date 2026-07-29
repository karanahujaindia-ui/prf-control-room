# PRF Control Room

A mobile-first maintenance flagging app for Punch Ratna Fasteners. Department
supervisors flag maintenance issues, the control room assigns them to a
technician with a stipulated SLA, technicians work and resolve them, and
everyone can pull records/CSV exports of the full history.

Built as a React + Vite PWA on top of Supabase (Postgres + Auth + Realtime).

## Roles

| Role | What they can do |
|---|---|
| `supervisor` | Raise issues for their department, view records |
| `control_room` | See all incoming issues, assign a technician + SLA, view records |
| `technician` | See jobs assigned to them, start and resolve jobs |
| `admin` | Everything — useful for you/IT during rollout |

## Departments baked in

Edit `src/lib/departments.js` any time — this one file drives every dropdown
in the app. It currently ships with:

- **RM Processing** — Annealing, Pickling, Phosphating, Wire Drawing
- **Forging** — Hot Forging, Header, Trimming
- **Heat Treatment** — Hardening, Tempering, Furnace
- **Rolling** — Thread Rolling, Point Rolling
- **CNC Machining** — Turning, Drilling, Tapping
- **Quality** — Incoming Inspection, In-process, Final Inspection, Lab
- **Utilities** — Compressor, Boiler, DG Set, Electrical
- **Stores**
- **Other**

Priorities and their default SLA are also in that file:
Low (24h), Medium (8h), High (2h), Critical/line-down (30min). Control room
can override the SLA minutes per-issue at assignment time.

## 1. Set up Supabase

1. Create a free project at [supabase.com](https://supabase.com).
2. Open the SQL editor and run everything in `schema.sql`.
3. Go to **Authentication → Users** and manually create one auth user per
   person (supervisors, control room staff, technicians) — email + password
   is simplest for shop floor use.
4. For each user, copy their UUID and insert a matching row into `profiles`
   (see the commented example at the bottom of `schema.sql`) with their
   `role` and, for supervisors, their `department` key (e.g. `rm_processing`).
5. Go to **Project Settings → API** and copy the **Project URL** and
   **anon public key**.

## 2. Configure the app

```bash
cp .env.example .env
```

Fill in `.env` with the URL and anon key from step 1.5.

## 3. Run it

```bash
npm install
npm run dev
```

Open the printed local URL. On a phone, use `npm run dev -- --host` (already
the default here) and open `http://<your-computer-ip>:5173` on the same
Wi-Fi, then "Add to Home Screen" to install it as a PWA.

## 4. Deploy

Any static host works since this is a Vite build — Vercel, Netlify,
Cloudflare Pages, or your own server:

```bash
npm run build
```

Deploy the `dist/` folder, and set the same two env vars in your host's
environment settings (they need the `VITE_` prefix to be picked up at build
time).

## Notes on the SLA logic

- Priority sets a *default* SLA when control room assigns an issue, but the
  minutes field is editable per-issue — for a genuine line-down emergency
  they can tighten it further.
- SLA breaches don't auto-escalate anywhere; they turn the issue card red
  and show a live `+Xh Ym` overrun on the dashboard and in Records, so
  control room can review and act at a glance.
- All of this lives in `src/lib/departments.js` and `src/pages/ControlRoom.jsx`
  if you want to change the behavior later.

## Bulk-creating accounts (test or real)

Instead of adding people one by one in the Supabase dashboard, `scripts/create-accounts.mjs`
takes a CSV and creates each auth user + their matching `profiles` row in one run.
Safe to re-run — it skips/reuses users that already exist rather than erroring.

1. Copy `scripts/test-roster.csv` (already filled with 3 throwaway test accounts)
   or `scripts/roster.example.csv` (template for your real team) and edit as needed.
   Columns: `name,email,password,role,department`. `role` is one of
   `supervisor`, `control_room`, `technician`, `admin`. `department` only matters
   for supervisors — use a key from `src/lib/departments.js` (e.g. `rm_processing`).
2. Get your **service role key** from Supabase: Project Settings → API →
   `service_role` secret. This key bypasses RLS entirely — never put it in
   `.env`, never ship it in the deployed app, only use it locally for this script.
3. Run it:

   ```bash
   SUPABASE_URL=https://your-project-ref.supabase.co \
   SUPABASE_SERVICE_ROLE_KEY=your-service-role-key \
   npm run create-accounts -- scripts/test-roster.csv
   ```

4. It prints a line per person — `CREATED`, `EXISTS` (already there, profile
   still updated), or `FAIL` with the reason. Log in with any of the test
   accounts to try the flow end to end.
5. When you're happy, delete the test users from Supabase Authentication (their
   `profiles` rows cascade-delete automatically), then run the same command
   again against your real roster CSV.

## Extending later

- Push notifications for technicians (would need a Supabase Edge Function +
  a notification provider, since browser push needs a backend trigger).
- Photo attachments on issues (Supabase Storage bucket + an `<input
  type="file">` in `RaiseIssue.jsx`).
- Auto-escalation on breach (e.g. notify a shift manager) — a Supabase Edge
  Function on a cron schedule checking for breached, unresolved issues.

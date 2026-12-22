# Barber Shop website

React and Tailwind CSS site powered by Vite. The local dev server can use `data/appointments.json`; Vercel uses Supabase Postgres for shared persistent bookings.

```sh
npm install
npm run dev
```

Booking the form keeps the manual WhatsApp handoff: it opens a prefilled message to +212 604 388 456 for the visitor to send.

The barber dashboard is at `/admin`. The first Discord webhook gets a clear appointment booked or completed embed. The second webhook gets the full Monday-to-Sunday calendar refreshed after either event. The dashboard lists appointments by week and lets the barber mark each visit complete. Keep webhook URLs and the dashboard PIN in private environment variables.

## Supabase setup

1. Create a Supabase project.
2. In the Supabase SQL Editor, run `supabase/migrations/202612220001_create_appointments.sql`.
3. Copy the project's URL and its secret API key into `SUPABASE_URL` and `SUPABASE_SECRET_KEY` in `.env`. A legacy `service_role` key is also accepted.
4. Add `DISCORD_EVENTS_WEBHOOK`, `DISCORD_CALENDAR_WEBHOOK`, and a private `ADMIN_PIN` to `.env`.
5. Restart `npm run dev`. The local app will now use Supabase instead of the JSON file.

## Vercel setup

Import this `website` folder as the Vercel project root. Vercel builds the Vite site and serves the API from `api/[...path].mjs`. Add the same five environment variables (`SUPABASE_URL`, `SUPABASE_SECRET_KEY`, both Discord webhooks, and `ADMIN_PIN`) in Vercel Project Settings for Production and Preview, then redeploy. Never expose the Supabase secret key or Discord webhook URLs in browser code or Git.

To run the local Node server after building:

```sh
npm run build
npm start
```

Replace the editable artwork in `assets/`. The interactive particle title is in `src/ParticleTitle.jsx`.

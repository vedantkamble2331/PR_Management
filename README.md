# Lumière — nightclub guestlist platform

A production-shaped guestlist system for a nightclub: promoters share personal
invite links, guests register themselves, door staff scan passes on the night,
and the club settles promoter payouts from what actually happened at the door.

Four roles, four interfaces, one codebase.

**Live demo: https://lumiere-guestlist.netlify.app**

The demo runs entirely in the browser on sample data, so there is nothing to
sign up for and nothing it can write to a real database. Start with **Open
Decks**, the always-open event: register as a guest, then open the door screen
and check the pass in. The promoter, door and admin sign-in screens each print
their own demo password, so none is reproduced here.

| Role | Does |
|---|---|
| **Guest** | Opens a promoter's link, registers a group, gets a QR pass |
| **Promoter (PR)** | Shares links, watches registrations and arrivals, tracks earnings |
| **Door staff** | Scans passes, admits groups, records cover collected |
| **Admin** | Runs events and promoters, watches the night live, settles payouts |

## Tech

React 19, TypeScript, Vite, Tailwind, React Router, TanStack Query,
React Hook Form + Zod, Framer Motion, Recharts, html5-qrcode.

Backend is Postgres on Supabase. The browser holds only the anon key, and every
privileged operation goes through a `SECURITY DEFINER` RPC that validates a
session token server-side.

## Architecture notes

**One API interface, several backends.** `src/api/index.ts` defines a single
`GuestlistApi` interface implemented four ways: an in-browser mock, Supabase,
and an n8n webhook adapter. `VITE_API_MODE` picks one at build time, so the
entire UI is written against the interface and never against a backend.

That is what lets this run as a self-contained demo with no database.

**Security model.** Row-level security is enabled on every table with *no
policies at all*, which is deliberate: it means no table is reachable over the
REST API, and the only path to data is through the definer functions, each of
which checks a session and a role first. Passwords are bcrypt hashes that never
leave the database. The admin and door logins throttle failed attempts with
exponential backoff, keyed per client so one attacker cannot lock out the real
owner.

**Why charts are printed, not rasterised.** The event report exports to PDF via
the browser's own print pipeline rather than a canvas library, because the
charts are live SVG and the theme is CSS variables; canvas exporters render
both badly.

## Running it

```bash
cd app
npm install
cp .env.example .env     # defaults to mock mode
npm run dev
```

With `VITE_API_MODE=mock` the app runs entirely in the browser on seeded data,
with no backend. The login screens display their own demo credentials in this
mode, so nothing needs configuring.

To point it at a real Supabase project, set `VITE_API_MODE=supabase` plus
`VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.

```bash
npm run build     # tsc -b && vite build
npm run lint      # oxlint
```

## Status

Built as a portfolio project. The legal pages (privacy policy, terms, cookie
policy) are templates written around India's DPDP Act 2023 and carry
placeholders; they are illustrative and have not been reviewed by a lawyer.

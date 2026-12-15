# Guestlist app

Club guestlist — guest registration, entry passes, door scanning, admin & PR
dashboards. Built phase by phase per the architecture plan (`../Guestlist App
Architecture and Phased Build Plan.md`).

React + TypeScript + Vite · Tailwind · TanStack Query · React Hook Form + Zod ·
Framer Motion · qrcode. One API layer (`src/api`) switches between **mock** data
(Phases 0–4) and **n8n** (Phase 5) via `VITE_API_MODE`.

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:5173. The dev server is also exposed on your Wi-Fi, so you
can open the printed Network URL on your phone.

## Where to look

| URL | What |
| --- | --- |
| `/` | Dev hub — links to all four areas |
| `/e/EVT001?pr=RAHUL` | **Guest flow** (Phase 1): event → register → pass |
| `/e/EVT002?pr=ANJALI` | A **closed** event (registration cutoff passed) |
| `/style` | Style guide — every component in its states |
| `/door` `/admin` `/pr` | Placeholders (Phases 2–4) |

## Status

- **Phase 0 — Foundation:** design system ("Afterglow"), app shell, routing,
  mock API with sample data (2 events, 5 PRs, 60 guests), style guide. ✅
- **Phase 1 — Guest flow:** event page with live cutoff countdown, registration
  with entry-type composition (couples / male stags / ladies), animated QR pass,
  save-as-image, add-to-home-screen, plus closed / expired / duplicate-phone /
  incomplete-link states. ✅
- Phases 2–6: not started.

## Project layout

```
src/
  api/         one API layer: types, mock data + store, mock & n8n impls
  components/  shared components + ui/ primitives
  features/
    guest/     EventPage, RegisterPage, PassPage
  lib/         token (signed pass), formatting, countdown, pass-image
  pages/       hub, style guide, placeholders, 404
```

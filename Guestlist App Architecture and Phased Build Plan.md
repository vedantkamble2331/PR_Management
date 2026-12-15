# Guestlist App: Architecture and Phased Build Plan

Dec 8, 2026 · @Sans

## Verdict: keep n8n, change what sits behind it

Keeping n8n as the backend is worth it for version 1 at one club. It already works, you can change logic without redeploying, and adding WhatsApp or email later is a few nodes. Two parts of the prototype will not hold up at real door volume, so they get replaced in Phase 6, not now.

| Part | Keep for v1? | Why |
| --- | --- | --- |
| n8n workflows as the API | Yes | Working, easy to change, free on your server |
| Signed QR passes (HMAC) | Yes | Already secure against fake and edited passes |
| Google Sheets as the database | Until Phase 6 | Slows past a few thousand rows; two door phones scanning one pass at the same second can both admit. Sheets stay as the reporting view, filled automatically |
| Door PIN as the only login | Until Phase 6 | Fine for staff; club admins and PRs need real accounts to see only their own data |

The frontend talks to the backend through one small API layer. Phases 1–4 run that layer on fake data, Phase 5 points it at n8n, and Phase 6 moves the recording of entries to Postgres inside n8n, while Google Sheets keep showing the results. The app's screens never change when the backend does.

## Architecture

&#91;embedded content: system architecture · web app, n8n, data\]

All four areas of the web app reach n8n through one API layer over HTTPS. n8n holds every rule and is the only thing that touches the data, so swapping Sheets for Postgres in Phase 6 changes nothing in the app.

## Users and screens

Four roles use one web app; each sees only their own screens. Guests never log in, door staff use a PIN, and the club admin and PRs get accounts in Phase 6 (a shared admin password until then).

| Role | Screen | What it does |
| --- | --- | --- |
| Guest | Event page | Opened from a PR's link: event poster, date, cutoff countdown, PR name |
| Guest | Register | Name, phone, group size, consent; inline validation; "list closed" state after the cutoff |
| Guest | My pass | Animated QR pass, group size, entry cutoff, Add to Home Screen, save as image |
| Door staff | Door login | Event and PIN |
| Door staff | Scanner | Full-screen camera, big green or red result, sound and vibration, partial-group entry |
| Door staff | Search | Find a guest by name or phone when their phone is dead; check them in by hand |
| Door staff | Tonight | Live count of people inside, last 20 check-ins |
| Club admin | Events | Create, edit and close events; set cutoffs, door PIN, capacity, poster |
| Club admin | PRs | Add PRs; copy or share each PR's link and QR for each event |
| Club admin | Live night | People inside vs. capacity, arrivals per 15 minutes, arrivals per PR, updating live |
| Club admin | Guestlist | Search, filter by PR or status, export to Excel |
| Club admin | PR report | Registered, arrived and show-up rate per PR; payout total at a per-head rate |
| PR | My links | Personal link and QR per event, one-tap share to WhatsApp and Instagram |
| PR | My guests | Who registered and who has arrived, per event |
| PR | My earnings | Arrivals and payout per event, matching the club's PR report |

## Owner reporting

Owners and PRs never see the database: they read a live dashboard, Google Sheets that fill themselves, and a summary after each night. The database only records entries; these five outputs are what the club pays for.

| Output | Who | What it shows | Updates |
| --- | --- | --- | --- |
| Live night dashboard | Owner, manager | People inside vs. capacity, arrivals per 15 minutes, arrivals per PR | Every few seconds during the night |
| Event sheet (Google Sheets) | Owner, accountant | Summary tab: registered, arrived, show-up rate, peak hour, payout total; Guests tab with every pass | Every 5 minutes, synced by n8n |
| PR sheet (one file per PR) | Each PR, view only | Their guests per event, who arrived, their payout | Every 5 minutes |
| Morning-after summary | Owner | WhatsApp or email: totals, top PRs, busiest hour, change vs. last week | 10 am after each event |
| Trends page | Owner | Show-up rate per PR across nights, repeat guests, how fast lists fill, capacity used | After each night |

- The sheets are copies. Editing one by hand changes nothing in the records, and the next sync puts the real numbers back, so payouts can't be disputed.
- Each PR gets a separate file because Google Sheets shares whole files, not single tabs.
- The insights owners act on: which PRs bring guests who actually arrive, when the door peaks (staffing), when the list fills (cutoff times), and who keeps coming back.

## Logic: what happens at the door

&#91;embedded content\]

The cheap checks run first: a fake pass is rejected before n8n reads the sheet. Only a pass that clears all five changes any data.

## Data model

Six tables cover v1. Events, PRs, Guests and CheckIns already exist in your sheet; Settings and DoorStaff are added, and new columns are marked *new*. The same tables move to Postgres in Phase 6 unchanged.

| Table | Key fields | Notes |
| --- | --- | --- |
| Settings | club\_name, logo\_url, brand\_color, admin\_password\_hash, payout\_per\_head | One row; drives branding across the app |
| Events | event\_id, event\_name, date, reg\_close, entry\_close, door\_pin, status, *capacity*, *poster\_url*, *description*, *max\_group* | One row per night |
| PRs | pr\_code, pr\_name, phone, active, *email*, *payout\_per\_head* | Per-PR rate overrides the club default |
| Guests | pass\_id, event\_id, pr\_code, name, phone, group\_size, token, checked\_in, status, created\_at, last\_checkin\_at | One row per pass (a pass covers a group) |
| CheckIns | time, pass\_id, event\_id, pr\_code, name, admitted, door, *method* | One row per scan; method = scan or manual |
| DoorStaff | *name, event\_id, door, active* | Optional in v1; lets the log show who scanned |

Rules the data enforces: one pass per phone per event; `checked_in` never exceeds `group_size`; a pass stops working after `entry_close`; check-ins are never deleted, only added.

## API: the n8n endpoints

The app needs 12 endpoints; 2 already exist. Each one is a small n8n workflow (Webhook → logic → Respond to Webhook), all returning JSON as `{ ok, data }` or `{ ok: false, error }`. Phase 1–4 screens call fake versions of exactly these.

| Method | Path | Used by | Purpose | Access |
| --- | --- | --- | --- | --- |
| POST | /gl-register | Guest | Register and get a pass (exists) | Public |
| POST | /gl-checkin | Door | Verify and admit a pass (exists) | Door PIN |
| GET | /gl-event | Guest | Public event details for the event page | Public |
| POST | /gl-door-login | Door | Check event + PIN, return a door session token | Public |
| GET | /gl-door-search | Door | Find guests by name or phone for manual entry | Door session |
| POST | /gl-door-manual | Door | Check in a guest found by search | Door session |
| GET | /gl-door-tonight | Door | People inside and last 20 check-ins | Door session |
| POST | /gl-admin-login | Admin | Check the admin password, return a session token | Public |
| GET, POST | /gl-admin-events | Admin | List, create, edit, close events | Admin session |
| GET, POST | /gl-admin-prs | Admin | List, add, edit PRs | Admin session |
| GET | /gl-admin-guests | Admin | Guestlist with filters, for the table and export | Admin session |
| GET | /gl-admin-live | Admin, PR | Live counts, arrivals over time, per-PR report | Admin session or PR link token |

Sessions in v1 are signed tokens made the same way as passes (HMAC with a different secret), sent in an `Authorization` header and checked by a shared first node in each protected workflow. They expire after 12 hours.

## Tech stack for the frontend

One React app in TypeScript, built with Vite and installable as a phone app (PWA). With n8n as the API there is no need for a server framework like Next.js.

| Need | Choice | Why |
| --- | --- | --- |
| App framework | React + TypeScript + Vite | Fast to build and run, typed, huge ecosystem |
| Styling and components | Tailwind CSS + shadcn/ui | Polished, accessible components you own and can restyle |
| Animation | Framer Motion | Pass reveal, scan result, page transitions |
| Routing | React Router | Separate areas: /e/:event, /door, /admin, /pr |
| Data fetching | TanStack Query | Caching, retries, live refresh every few seconds for counts |
| Forms | React Hook Form + Zod | Same validation rules in every form |
| QR | `qrcode` (draw) + `html5-qrcode` (scan) | Same scanner already proven in the prototype |
| Charts | Recharts | Arrivals over time and per-PR bars on the admin screens |
| Installable app | vite-plugin-pwa | Add to Home Screen; door app opens full screen |
| Hosting | Netlify or your own domain | Static files over HTTPS, which the camera requires |

The API layer is one file, `api.ts`, with the same functions in two versions: `mock` (fake data in the browser) and `n8n` (real calls). One setting, `VITE_API_MODE`, picks which one runs.

## Phases

Seven phases, each ending with a checklist you run yourself; the next phase starts only when every box is ticked. Phases 0–4 build the whole app on fake data, Phase 5 connects n8n, Phase 6 makes it ready for a real club.

&#91;embedded content: build roadmap · 7 phases\]

### Phase 0: Foundation

Project setup, design system and app shell: colours, type, buttons, inputs, cards, dark theme, the four areas as empty pages, and the mock API with realistic sample data (2 events, 5 PRs, 60 guests).

- [ ] The app runs on your laptop with one command
- [ ] All four areas open: /e/EVT001?pr=RAHUL, /door, /admin, /pr
- [ ] A style page shows every component in its states (normal, hover, error, loading)
- [ ] It looks right on your phone (open it over your Wi-Fi)

### Phase 1: Guest flow

Event page, registration form and the animated pass. Closed, expired and duplicate-phone states included.

- [ ] A PR link opens the event page with the right PR name and a live cutoff countdown
- [ ] Wrong inputs show clear messages before submitting
- [ ] Submitting shows the pass with QR, group size and cutoff; reloading keeps it
- [ ] Registering the same phone again returns the same pass
- [ ] After the cutoff, the form shows "Guestlist closed"
- [ ] The pass can be added to the home screen and saved as an image

### Phase 2: Door app

PIN login, full-screen scanner, result screens, partial-group entry, manual search and the Tonight view.

- [ ] A wrong PIN is refused; the right PIN opens the scanner
- [ ] Valid, used, fake, expired and wrong-event passes each show their own result
- [ ] A group of 4 can enter as 2 + 2
- [ ] Search finds a guest by part of a name or the last 4 digits of a phone and checks them in
- [ ] Tonight updates right after each check-in
- [ ] 20 scans in a row stay under 2 seconds each on your phone

### Phase 3: Club admin dashboard

Events, PRs and share links, Live night, Guestlist table with export, PR report with payouts. Also the owner reporting designs on sample data: the Trends page, the event sheet and PR sheet layouts, and the morning-after summary wording.

- [ ] Create an event; it appears on the guest page with the right cutoffs
- [ ] Add a PR; their link and QR copy and share correctly
- [ ] Live night counts change as door check-ins happen (in another tab)
- [ ] Guestlist search and filters work; export opens in Excel
- [ ] The PR report totals match the Guestlist table by hand for one PR
- [ ] The Trends page shows which PR brings the most guests who arrive, and when the door peaks
- [ ] You approve the event sheet and PR sheet layouts (sample files)
- [ ] You approve the morning-after summary wording

### Phase 4: PR portal

My links, My guests and My earnings, reached through a private PR link.

- [ ] A PR sees only their own guests and numbers
- [ ] Share to WhatsApp opens WhatsApp with the link filled in
- [ ] Earnings match the club's PR report for the same event

### Phase 5: Connect n8n

Switch the API layer from mock to n8n, one area at a time: guest, then door, then admin, then PR. Build the 10 new workflows from the API table.

- [ ] Every Phase 1–4 checklist passes again with real n8n and the real sheet
- [ ] Turning off n8n shows a friendly "can't reach the guestlist" message, not a blank screen
- [ ] Admin endpoints refuse requests without a valid session

### Phase 6: Ready for a real club

**Rescoped 11 Dec 2026.** Phase 5 did not go the way this document assumed. Instead of n8n over Google Sheets, the app was built straight onto Supabase Postgres, with Row Level Security on every table and all privileged work behind SECURITY DEFINER functions. Several Phase 6 items were therefore finished early, and two stopped making sense. The list below is rewritten against what actually exists.

**Already done in Phase 5, not Phase 6 work any more**

- Entries are recorded in Postgres, not Sheets.
- RLS is on for every table with no policies, so only definer functions reach data. The browser carries only the anon key.
- Logins exist for all three staff roles: shared admin password, PR code, and a door staff password with strength rules and lockout.
- Check-ins go through one definer function, so the Sheets race this document worried about cannot happen in the same form. It still needs an explicit test before anyone trusts it.

**Dropped**

- WhatsApp pass delivery. A guest downloads the pass or screenshots it, which needs no provider, no template approval and no per-message cost.
- Two-way sheet sync, and the check that hand edits get restored. Sheets is no longer the store, so there is nothing to sync back from. Excel stays as an export for the owner, not as the database.

**Still to do**

- [ ] Two phones scanning the same pass at once admit it only once. Test it rather than assume it
- [ ] 500 registrations and 300 check-ins in a test night stay fast
- [ ] Per-user admin and PR accounts, replacing the shared admin password
- [ ] Admin password gets the strength rules and lockout the door password already has, and stops being printed on the login screen
- [ ] Deployed on your own domain
- [ ] Real database backups: Supabase Pro daily backups and point-in-time recovery, or a scheduled dump. A CSV export is a report, not a backup
- [ ] A full export covering events, PRs, guests and check-ins, so a night can be reconstructed from the file
- [ ] The morning-after summary arrives at 10 am with numbers matching the dashboard
- [ ] Full dry run at the club with 2 PRs and 20 test guests, paper list kept as backup
- [ ] The code is in version control. It is not, today, and nothing else here should ship before that

## Open questions before Phase 1

Phase 0 can start now; these answers shape Phase 1 onward.

- [ ] **Brand:** a product name, logo and colours, or should Phase 0 propose a look?
- [ ] **Entry types:** do clubs need stag, couple and ladies entry types, each with its own rules or door price?
- [ ] **Door payments:** does the door collect cover charges (e.g. after a set time) that the app should record?
- [ ] **PR payouts:** a flat amount per person who arrives, or different rates by entry type or time?
- [ ] **Capacity:** should registration stop when an event reaches capacity, or only warn the admin?
- [ ] **Languages:** English only for v1, or others for guests?

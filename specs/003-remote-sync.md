# Spec 003 — Save user data remotely (cloud backup + sync)

| | |
|---|---|
| **Status** | Awaiting Approval |
| **Type** | Feature |
| **Branch** | `003-remote-sync-claude` |
| **Requirements touched** | FR-25, FR-26, NFR-1, NFR-2, NFR-4, NFR-6 (amended); new FR-28 – FR-31 |
| **Owner request (verbatim)** | "I would like to save user data remotely as well" |

## 1. Interpretation

Trip and event data will be saved **both** on the phone and to a cloud database. The phone stays the primary copy: logging never waits on the network (NFR-1, NFR-2), and changes upload in the background whenever there's signal. After this ships:

- A user can **sign in** (optional; see Q5). While signed in, every trip and event they create or edit is queued locally and uploaded the next time the app is open and online.
- If the phone is lost, or Safari deletes the app's storage (OQ-10), signing in on any device **restores** all of that user's trips.
- The same person can use the app on two devices; their trips sync between them.
- The app shows a small **sync status** (for example "All trips backed up" or "3 changes waiting for signal"), so a user knows whether it's safe to delete the app or switch phones.
- Each user's data is visible only to that user. You (the owner) can also see all data as the database admin.

> **Update 2026-12-19 (spec 004 Q10, D-003):** spec 004 now builds the on-device data layer (IndexedDB trips/events with UUIDs, `updatedAt`, `deletedAt`). When this spec resumes, drop its storage tasks and add only `userId`, the outbox and the `meta` store, through a version-2 database upgrade.

**Dependency:** there is no data model or local storage yet (FR-25 isn't implemented). The local schema has to be designed around sync from day one: client-generated IDs, `updatedAt` timestamps, deletion markers and a queue of changes waiting to upload. So this spec also builds the **local data layer** (Trip/Event storage in IndexedDB) and the sync on top of it. It does **not** build the trip-logging screens. Those come in later specs and will write through this layer.

### Out of scope
- Trip setup, logging and review screens (FR-3 – FR-24): later specs.
- Sharing trips between different users, public links, team or crew accounts.
- Export (CSV etc.): still v2, though the owner can query everything in the database dashboard.
- Background sync while the app is closed. iOS doesn't support it for web apps; uploads happen only while the app is open.
- An in-app "delete my account" option (see Q8).

## 2. Open questions / assumptions

| # | Question | Proposed assumption if unanswered | Owner answer |
|---|----------|-----------------------------------|--------------|
| 1 | **What's remote saving for?** Backup/restore only, use on multiple devices, or getting the data out for analysis? | All three for the same person: backup + restore, sync across that person's devices, and the owner can query the data in the database dashboard. No in-app export yet. | |
| 2 | **Which backend?** See the options table below. | **A: Supabase.** | |
| 3 | **Who can create an account?** The app URL is public. | **Invite-only.** Public sign-ups are disabled, and you invite testers by email from the dashboard. This prevents strangers from filling your database or using up the free tier. | |
| 4 | **Sign-in method?** | **6-digit code sent by email**, typed into the app. Not a "magic link": on iPhone a link opens in Safari, and Safari's storage is separate from the Home Screen app's, so the app would stay signed out. No passwords to manage. | |
| 5 | **Is sign-in required to use the app?** | **Optional.** The app works fully while signed out (local only), with a gentle "Sign in to back up your trips" prompt. When you first sign in on a device, any trips already logged there are attached to your account and uploaded. Signing in needs signal once; you can do it at the dock. | |
| 6 | **Upload GPS coordinates (FR-27) too?** | **Yes.** They're part of the event. The sign-in screen says so in one line ("Trips, including locations, are backed up to your account"). | |
| 7 | **Build it now, or after the trip-logging specs?** | **Now**, as the data layer, so later screens get sync for free and nothing needs migrating. Until the logging screens exist, it's verified by automated tests plus a **dev-only** "Create sample trip" button that shows only on `localhost`. | |
| 8 | **Deleting cloud data / accounts?** (related to OQ-7) | v1: **Sign out** only. Signing out with uploads still pending shows a warning first. Data or account deletion is done by the owner in the dashboard on request. | |

**Overlaps with `OPEN_QUESTIONS.md`:** **OQ-10** (storage eviction). Backup makes eviction recoverable rather than catastrophic, but unsynced changes can still be lost, so I'd keep OQ-10's Home Screen and persistent-storage assumptions. **OQ-7** (deletion) affects how deletes sync; deletion markers are built in either way. OQ-1 to OQ-4 aren't affected: behavior type is stored as a string key, whatever the final list turns out to be.

### Backend options (Q2)

| | A. Supabase (recommended) | B. Firebase / Firestore | C. Own backend (e.g. Cloudflare Workers + D1) |
|---|---|---|---|
| Database | Postgres (SQL, easy to query and export for analysis) | NoSQL documents | SQLite |
| Access control | Database row-level security: each row is readable only by its owner | Security rules | Code we write |
| Sign-in | Email 6-digit code, built in | Email + password (email links and Google pop-ups are unreliable inside installed iPhone web apps) | We build it |
| Offline + sync | We write a small sync layer (~250 lines), fully under our control | **Built in**: the SDK queues offline writes itself (least code) | We write sync plus the server |
| Free tier gotcha | **Projects pause after ~1 week with no activity.** In the off-season, uploads wait (nothing is lost, because the phone keeps the queue) until you click "Restore" in the dashboard. The $25/mo Pro plan removes this. | Doesn't pause | Doesn't pause |
| Lock-in / size | Open source, standard Postgres; ~50 KB client | Google-specific data format; larger client (~300 KB+) | None, but most code and upkeep for you |

Supabase wins on simple sign-in inside an installed iPhone app, plain SQL for looking at your sighting data, and portability. Its weakness is the pause on the free tier. If that's a deal-breaker, B is the next choice.

## 3. Technical details

### Proposed requirement changes (applied to `REQUIREMENTS.md` only once approved)
- **NFR-6 (amended):** "No analytics or tracking. Trip/event data, including event coordinates, leaves the device only for a signed-in user, only to the project's sync backend over HTTPS, and is readable only by that user (and the project owner as database administrator)."
- **Overview, out of scope:** "Multi-user accounts, sharing, or social features" becomes "Sharing or social features. Accounts exist only so a person can back up and sync their own data."
- **FR-28:** A user can sign in with an emailed one-time code, and sign out. Using the app does not require signing in (pending Q5).
- **FR-29:** While signed in, every trip/event create, edit or delete is saved locally first, then uploaded automatically whenever the app is open and online. Uploading never blocks or slows logging.
- **FR-30:** Signing in on a device downloads all of that user's trips (restore / second device). Trips already logged on that device while signed out are attached to the account and uploaded.
- **FR-31:** The app shows sync status: signed out, all backed up, or N changes waiting. It warns before signing out with changes still waiting.

### UI / navigation
- **Home screen:** the two FR-1 actions are unchanged. A small text link at the bottom shows sync status and opens the Account screen: "Sign in to back up" when signed out, otherwise "✓ Backed up" or "3 waiting for signal". It is deliberately not a third primary button.
- **Account screen:** email field → "Send code" → 6-digit code field → signed in. When signed in it shows the email, the sync status, the last successful sync time, a "Sync now" button and "Sign out".
- Navigation uses a simple hash router (`#/`, `#/account`). Later screens will reuse it.

### Data model
Stored locally in IndexedDB (no library; a thin wrapper) and mirrored remotely in Postgres:

- **Trip**: `id` (UUID made on the device), `userId` (empty while signed out), `boatName`, `startTime`, `createdAt`, `endedAt`, `status`, **`updatedAt`**, **`deletedAt`** (deletion marker)
- **Event**: `id`, `tripId`, `userId`, `behaviorType` (string key), `timestamp`, `latitude`, `longitude`, `note`, `createdAt`, **`updatedAt`**, **`deletedAt`**
- **Local only:** an `outbox` store (changes waiting to upload) and a `meta` store (last download checkpoint, current user).
- **Remote only:** `server_updated_at`, set by a database trigger and used as the download checkpoint (phone clocks can be wrong).
- The schema and access rules live in the repo as `supabase/migrations/0001_init.sql`, so the database can be rebuilt from scratch.

### Logic & edge cases
- **Writes (NFR-2, NFR-4):** each change is written to its record *and* to the outbox in one IndexedDB transaction, so a crash can't save one without the other. The UI updates once that local write commits, in milliseconds. The network is never awaited.
- **Upload:** drain the outbox in batches, overwriting the server copy by `id`, and remove each entry once the server confirms it. Runs about 2 seconds after a change, when the phone regains signal, when the app comes back to the foreground, and at startup. Retries back off. Failures never surface as errors while logging; they only change the status text.
- **Download:** fetch rows changed since the last checkpoint. **Conflicts: whichever version was edited last wins** (by `updatedAt`). A record with an upload still waiting is never overwritten by a download. For one person on at most a couple of devices, that's enough.
- **Deletes:** never removed outright. A deletion marker (`deletedAt`) is set and synced, so another device can't bring the record back.
- **Sign-in on a device with signed-out trips:** stamp them with the user ID and queue them all for upload.
- **Sign-out:** if the outbox isn't empty, warn first ("3 changes haven't been backed up yet"). After signing out, local data stays on the device but is no longer synced.
- **Offline app shell:** the Supabase client is **saved into the repo** (`web/vendor/`, pinned version) instead of loaded from a CDN. That way the service worker can cache it and the app still starts with no signal. Add it to `PRECACHE_URLS`.
- **Config:** the Supabase project URL and its public ("anon") key go in `web/js/config.js`. The key is designed to be public; row-level security is what protects the data. No secrets go in the repo.
- **Paused free-tier project:** treated like having no signal. The outbox keeps everything, and the status reads "Waiting to sync."

### Testing approach
- **Unit tests** (`node:test`, no new dependencies) for the logic that doesn't touch the browser: who wins a conflict, which outbox entries supersede earlier ones, how downloaded rows merge, and stamping signed-out trips with a user ID.
- **Database access rules:** a SQL test script run against the Supabase project, checking that user B can't read or write user A's rows.
- **Manual checklist (owner, on a real phone):** sign in with a code inside the Home Screen app → create sample trips in airplane mode → reopen the app → turn signal back on → the status goes to "Backed up" → rows appear in the dashboard → sign in on a second device or browser → the trips appear → delete the Home Screen app, reinstall, sign in → the trips are restored.

## 4. Task list

- [ ] Owner: create a Supabase project, turn off public sign-ups, and share the project URL + anon key (setup steps go in DEV_SETUP)
- [ ] Add `supabase/migrations/0001_init.sql`: tables, triggers, row-level security; plus the access-rule test script
- [ ] IndexedDB wrapper: trips, events, outbox and meta stores; one transaction per change (FR-25, NFR-4)
- [ ] Sync engine: upload, download, conflict merge, retry schedule and triggers (FR-29, FR-30), with unit tests
- [ ] Auth: email-code sign-in and sign-out, attaching signed-out trips on sign-in (FR-28, FR-30)
- [ ] Hash router + Account screen + Home sync-status link (FR-31)
- [ ] Save the Supabase client into `web/vendor/`; update the service worker's precache list and cache version
- [ ] Dev-only "Create sample trip" button (shown only on localhost)
- [ ] Update `REQUIREMENTS.md` (NFR-6, overview, FR-28 – FR-31, data model), `DECISIONS.md` (D-003 backend), `OPEN_QUESTIONS.md` (OQ-10 note), `DEV_SETUP.md` (Supabase setup)
- [ ] Manual real-device checklist (owner)
- [ ] Raise PR referencing this spec and the FR/NFR IDs

## 5. Approval

- Owner approval: ☐

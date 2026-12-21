# Whale Watch Log — Product Requirements

Status: v0.2 (platform changed to mobile web app, D-002)
Owner: Project owner (human)
Last updated: 2026-12-20 (spec 009)

Requirement IDs are stable. Do not renumber; deprecate with a strikethrough note and add new IDs at the end of each section.

---

## 1. Product overview

Whale Watch Log is a mobile web app (an installable PWA, used in a phone browser or launched from the Home Screen) for passengers on whale watching trips. The user opens the app while waiting for the boat (or shortly after boarding), starts a trip log, records whale behaviors in real time with one-tap buttons, optionally annotates entries, and ends the trip. Later, they review past trips and drill into the behaviors recorded on each.

Primary usage context: outdoors, on a moving boat, bright sunlight, potentially wet hands, potentially no cell signal. Speed and one-handed operation matter more than density of information.

### Personas
- **Logger (primary):** a frequent whale watcher who wants a fast, low-friction way to record sightings as they happen.

### Out of scope (v1)
- Social features, and separate accounts per person. One shared logbook behind one password lets the crew back up and share trips (spec 003, D-007, D-008).
- Photo/video capture
- Export (CSV/share) — candidate for v2
- Tablet / desktop-optimized layouts, Apple Watch, and native app-store builds (the native iOS scaffold was dropped, see D-002 and D-005)

GPS tracking is now in scope for v1 (see FR-27) but is limited to tagging each event with a coordinate at the moment it's logged — it does not include continuous route tracking/breadcrumbs or geofencing. Review shows the saved locations on a map (FR-36) and on trip detail (FR-38).

---

## 2. Functional requirements

### 2.1 Home screen

- **FR-1** — On launch, the app shows a home screen with exactly two primary actions: **Log a trip** and **Review**.
- **FR-2** — If a trip is currently in progress on this phone (started but not ended), the home screen surfaces a way to resume it directly (e.g., a "Resume trip" affordance). This does not replace the two primary actions.

### 2.2 Trip setup (boat + time selection)

- **FR-3** — Tapping **Log a trip** navigates to a boat selection screen with three options: **Kai**, **Aloha**, and **Other**.
- **FR-4** — Selecting **Kai** shows Kai's time slots for the user to choose from: 7:30 AM, 9:50 AM, 12:20 PM, 2:40 PM and 5:00 PM (D-006).
- **FR-5** — Selecting **Aloha** shows Aloha's time slots for the user to choose from: 7:00 AM, 9:20 AM, 11:50 AM, 2:10 PM and 4:00 PM (D-006).
- **FR-6** — Selecting **Other** shows:
  - a free-text field for the boat name, and
  - a wheel-style time picker (hh:mm) for the trip start time, and
  - the optional captain and mate fields (FR-29).
- **FR-7** — For all boats, the trip's date (year, month, day) is inferred from the phone's current date; the user does not enter it during setup.
- **FR-8** — Duplicate trips are allowed: the app must not block or warn-and-prevent creating a second trip with the same boat + time + day combination. (A non-blocking informational cue is permitted; see OQ-6.)
- **FR-9** — Confirming boat + time creates the trip record and navigates to the live logging screen. For Kai and Aloha, tapping a time opens a short crew step (FR-29), and its **Start trip** button creates the trip.
- **FR-29** — After choosing a time, the user can pick an optional **Captain** and **Mate**, each from a fixed list (`web/js/config/crew.js`, the same for every boat), or choose **Other…** and type a name. The trip stores the names. The crew shows on the trip card and trip detail, and can be changed on trip detail (D-006).

### 2.3 Live logging screen

- **FR-10** — The logging screen presents **12 behavior buttons arranged in a 6×2 grid** (6 rows × 2 columns). Breach and Spyhop are on top, and Mother, Calf and Escort sit together (D-006).
- **FR-11** — Behavior labels, their grid positions and their button colors are defined in a single configuration source (`web/js/config/behaviors.js`) so the owner can reorder buttons to put the most frequent behaviors in the most convenient positions without touching layout code. Breach is red, Spyhop green, Comp pod orange, and Mother, Calf and Escort share one purple; the rest are dark blue (D-006). Peduncle throw and Fluke-up dive were renamed **Tail throw** and **Fluke**; past sightings show the new names (D-011).
- **FR-12** — Tapping a behavior button immediately creates a new **event** on the current trip. No confirmation step; logging must be one tap.
- **FR-13** — Each event records at minimum: behavior type and timestamp (device time at tap). Additional fields: see OQ-3.
- **FR-14** — The logging screen shows the trip's events as they accumulate (most recent first), displaying simple data elements per event (behavior name, time). An **Other** sighting also shows its note on the same line, cut with "…" if long: "Other · GoPro in the water" (D-011).
- **FR-15** — For any event, the user can add or edit an **optional free-text note**.
- **FR-16** — For any event, the user can **change its behavior type** after creation (e.g., correcting a mis-tap).
- **FR-17** — The logging screen has an **End trip** button that finishes logging for the trip and marks it ended. Home then opens with a **Trip ended** panel for the trip's star and notes (FR-34, FR-35), closed with **Done**. Trips ended by **End & start new** or **End & continue** don't show it (D-009).
- **FR-18** — Ending a trip requires a confirmation step (to prevent accidental endings), but the confirmation must be lightweight (single extra tap).
- **FR-27** — When an event is created (FR-12), the app also captures the device's current geographic coordinates (latitude/longitude) via the browser Geolocation API (requires HTTPS and the user's location permission) and stores them on the event. This capture must not block or delay event creation (see NFR-2): if a location fix isn't available yet or location access is off/denied, the event is still created immediately and its coordinates are stored as null. Coordinates are never backfilled after the fact, and are never edited afterwards (D-004).
- **FR-39** — After an **Other** sighting is saved (FR-12), a pop-up opens with a **GoPro in the water** button, which saves those words as the sighting's note and closes it, and an optional **What did you see?** box that saves by itself, then **Done**. If something was typed, the GoPro words go before it. **Done**, **‹ Back**, the phone's Back or a tap on the dimmed screen close it, keeping the sighting. Other behaviors open no pop-up (D-011).

### 2.4 Resuming ended trips

- **FR-19** — If a trip was ended prematurely, the user can locate that trip (via Review or an equivalent path) and **continue it**: the trip reopens for logging and new events append to it.
- **FR-20** — Continuing a trip is always an alternative to starting a new one; the app never forces the user into either path.

### 2.5 Review

- **FR-21** — The **Review** screen lists all trips as **cards**, filtered by **year**, with a control to change the selected year. Default: current year. A **Starred only** toggle shows only the year's starred trips (FR-35). It stays on when changing year or coming back from a trip, and is off whenever Review opens from Home (D-009). A **Show on map** button maps the trips the list shows (FR-36).
- **FR-22** — Each trip card shows at minimum: boat name, date, start time, and a summary (e.g., event count). v1 cards show boat, a ★ when starred (FR-35), date, start time, the crew when set ("Capt. Clint · Mate Bree", FR-29), the first line of the trip notes (FR-34), sighting count, and an "In progress" badge (D-004, D-006, D-009). A trip with a saved location also gets a small **Show on map** button in the card's corner, which opens that trip's map (FR-36, D-010).
- **FR-23** — Tapping a card opens a **trip detail** screen with a **table of all recorded behaviors** (events) for that trip, including behavior, time, note (if any), and location (FR-38).
- **FR-24** — From trip detail, the user can invoke **Continue trip** (supports FR-19), can still edit event notes/behaviors (FR-15, FR-16), and can star the trip and edit its notes (FR-34, FR-35). Its main button is **Done** ("Back to Home"), which goes Home once changes are saved; **Continue trip** sits under it as an outlined button (D-009). **Show on map**, an outlined button under the sightings, maps this trip (FR-36). An event's time and GPS location are never editable (D-003, D-004).
- **FR-28** — From trip detail, the user can **delete a trip** (two-tap confirm). The trip and its events are soft-deleted, and the deletion can be **undone** from the trip list until the user opens another screen (D-004).
- **FR-34** — Each trip can have optional **Trip notes**, up to 1,000 characters, describing the whole trip. They are entered on the Trip ended panel (FR-17) or on trip detail, and save automatically (D-009).
- **FR-35** — Each trip can be **starred** with one tap (**☆ Star this trip** / **★ Starred**), to mark trips worth reviewing, on the Trip ended panel or on trip detail. Tapping again removes the star (D-009).
- **FR-36** — **Show on map** opens a map of sightings: on the trip list, of the trips it shows (the year, or its starred trips); on trip detail, or on a trip card, of that trip. It appears only when a sighting has a location. Tapping a pin opens a panel with the trip, its date and number of sightings, each sighting on its own line with its time and behavior, oldest first, and **Open trip**. **‹ Back** returns to where the map was opened (D-010).
- **FR-37** — Map pins group sightings: the same trip, within 250 m of the group's first sighting, and at most 20 minutes after its last. A pin shows how many sightings it holds. Each trip's pins share one of 30 colors, in date order (D-010).
- **FR-38** — Each sighting on trip detail shows its location, read-only, as "Lat 20.79123, Long -156.51234" (decimal degrees, 5 places), for entering sightings on Happywhale. The sighting edit sheet shows no location (D-004, D-010).

### 2.6 Data lifecycle

- **FR-25** — All trip and event data persists locally on device (browser storage, e.g. IndexedDB) and survives closing the app/tab, browser termination, and device restart. (Storage-eviction risk on iOS: see D-003.) For a signed-in user, the data is also copied online (FR-31).
- **FR-26** — If the app is killed, the tab is closed, or the page crashes or reloads mid-trip, the trip and all previously logged events must be intact on next launch, and the trip is treated as in-progress (FR-2).

### 2.7 Cloud backup (spec 003, D-007)

- **FR-30** — A phone can sign in to the shared logbook with its password on the **Backup** screen, and sign out. The owner creates the one logbook account in Firebase and sets its password; there is no sign-up. Signing in is optional: every other feature works the same without it.
- **FR-31** — While signed in, every change is saved on the device first, then copied online (Firebase Firestore) automatically whenever the app is open and has signal. This never blocks or slows logging (NFR-1, NFR-2). Sighting locations are copied too.
- **FR-32** — Signing in on a phone brings back every trip in the shared logbook, deleted ones staying deleted. Trips already on the phone are added to it. Every signed-in phone sees and can edit every trip. While signed in, each launch (and each save) also brings in the other phones' changes: the later change wins, and a change still waiting on this device is never overwritten.
- **FR-33** — Once backup is set up, Home shows one small line under its buttons that opens the **Backup** screen: "Back up trips" when signed out, then "✓ Trips saved online", "Trips will save online when there's signal", or "Trips aren't saving online. Tap to sign in again." Signing out takes a second tap, which first says how many changes aren't online yet.

---

## 3. Non-functional requirements

- **NFR-1 (Offline-first)** — Every feature above must work with no network connectivity once the app has been loaded at least once (app shell cached by a service worker). No feature may block on a network call. The one exception is the map's pictures (FR-36): without signal, the map shows its pins on a plain background and says it needs signal (D-010).
- **NFR-2 (Speed of capture)** — From app-in-foreground on the logging screen, recording a behavior takes exactly one tap and reflects in the event list in under 500 ms.
- **NFR-3 (Outdoor usability)** — Behavior buttons must be large touch targets (≥ 44 CSS px, ideally larger) and legible in bright sunlight; respect the user's browser/OS text size where feasible. The logging screen uses larger buttons and text than the rest of the app (D-006). Text is about a fifth larger than in v1 with buttons kept the same size, and each behavior label is sized to fill its button (D-011).
- **NFR-4 (Data safety)** — Writes are committed immediately on each event; no batching that could lose events on crash. At most one trip is in progress on each phone (D-004, D-008).
- **NFR-5 (Platform)** — Mobile web app (PWA) for phone browsers: iOS Safari 16.4+ and current Android Chrome, portrait-oriented layout for v1, installable to the Home Screen, served over HTTPS. Plain HTML/CSS/JavaScript with no build step unless a decision in DECISIONS.md says otherwise (see D-002, which supersedes D-001). One library is copied into the app unchanged: Leaflet, for the map (D-010).
- **NFR-6 (Privacy)** — No analytics or tracking. Trip and event data, including coordinates, leaves the device only for a signed-in phone, only to the project's Firebase database over HTTPS, and is readable only by phones signed in to the shared logbook (and the owner as the Firebase project's administrator). The host (GitHub Pages) serves only static app files; no trip/event data is ever sent to it. PR previews and development copies save to separate test areas (spec 003). While a map is open, its pictures are downloaded from OpenStreetMap, which can tell roughly which area is on screen; no trips, sightings or notes are sent there (D-010).

---

## 4. Data model (initial sketch — refine per-spec)

- **Trip**: id (device-generated UUID), boatName, captain (nullable), mate (nullable), starred (true/false; missing on trips from before spec 007, read as false), notes (nullable, at most 1,000 characters), startTime (date+time; today's date + the scheduled slot, FR-7), createdAt, endedAt (nullable), status (inProgress / ended), phoneId (the phone that started or last continued it; missing on trips from before spec 003 revision 2, which count as every phone's), updatedAt, deletedAt (nullable; soft delete)
- **Event**: id (device-generated UUID), tripId, behaviorType (stable key, e.g. `breach`, not the display label), timestamp (device time at tap, per FR-13), latitude (nullable), longitude (nullable), note (nullable), createdAt, updatedAt, deletedAt (nullable; soft delete, D-003)
- **BehaviorType**: 12 entries of { key, label, tone } in `web/js/config/behaviors.js`; list order = grid position, tone = button color (FR-11). Retired keys (`blow`, `logging`, `mother_calf`) have no button, but old sightings keep showing their labels (D-006).

Stored on-device in IndexedDB (spec 004), database version 2 (spec 003). Two more stores support backup: `outbox` (one entry per trip or event waiting to go online, written in the same transaction as the change, NFR-4) and `meta` (this phone's `phoneId`, the signed-in account, the download checkpoint and the last-saved time).

Online copy (spec 003): Firestore documents at `users/{uid}/trips/{id}` and `users/{uid}/events/{id}`, where `uid` is the one shared logbook account (PR previews and dev copies under `previews/{area}/users/…`), with the same fields plus `savedAt`, set by Firestore's clock and used as the download checkpoint. Access rules: `firebase/firestore.rules`. At most one Trip is `inProgress` on each phone: starting or continuing a trip ends this phone's other in-progress trip, and leaves other phones' trips alone (D-003, D-004, D-008). Deletes are soft (deletedAt set, record kept) so cloud backup (spec 003) propagates them. Deleting a trip stamps the trip and its not-yet-deleted events with the same deletedAt; undo clears exactly that group (D-004).

Event.latitude/Event.longitude are populated from the device's location services at the moment of capture (FR-27): the latest fix from a GPS watch running during logging, if it is at most 30 seconds old (D-003); both are nullable and left null together when no fresh fix is available. Event.timestamp is always the device clock at tap time — it does not depend on location availability.

Duplicate boat+startTime+day Trip rows are legal (FR-8); Trip.id is the only uniqueness constraint.

---

## 5. Traceability

Every spec in `specs/` must list the FR/NFR IDs it implements or modifies. PRs must reference the spec file and IDs.

# Decisions Log

Resolved decisions, newest first. When an item from `OPEN_QUESTIONS.md` is answered, record it here with the format below and delete it from the open list.

Format:

```
## D-NNN — Title (YYYY-MM-DD)
**Resolves:** OQ-N (if applicable)
**Decision:** …
**Rationale:** …
**Affects:** FR/NFR IDs, files
```

---

## D-011 — Bigger text, Tail throw and Fluke, and a pop-up for Other (spec 009) (2026-12-20)
**Resolves:** — (owner request from user feedback; revisits D-006's names)
**Decision:**
- **Text about a fifth bigger** on every screen, with **buttons the same size** (padding shrinks instead). Sizes are named once at the top of `styles.css`. The map (pictures, credit, pin numbers) and the Home title are unchanged. The logging screen's title keeps its old size, as its header has no room.
- **Each behavior label as big as its own button allows** (owner). *Agent proposal, how:* `logging.js` tries whole pixel sizes and keeps the largest that fits inside the button's padding, never smaller than before. Words never split; a two-word label may go on two lines when that's bigger. Refitted when the grid changes size. *Not chosen:* one size for all 12.
- **Peduncle throw → Tail throw, Fluke-up dive → Fluke.** Same behaviors and keys, so past sightings show the new names. **Tail slap** and **Tail throw** both stay (owner).
- **Other opens a pop-up** after the sighting is saved, so logging stays one tap: **GoPro in the water**, or **What did you see? (optional)**, then **Done**. One quick choice only (owner). No keyboard until she taps the box.
- **The GoPro mark is the sighting's note** (owner): "GoPro in the water", before anything typed. No new field, so nothing changes in storage or backup.
- **An Other row on the logging screen shows its note**, "Other · GoPro in the water", in place of the ✎ (owner). Other behaviors keep the ✎.
**Rationale:** Owner, 2026-12-20: "If a question is unanswered, assume your assumptions are good: 2. Each option as big as it allows. 3. Keep both 4. Save it as a note 5. Just GoPro is fine 7. Other is fine. After that, the spec is approved". User feedback asked for bigger text and a quick way to mark when the underwater GoPro went in.
**Affects:** FR-11, FR-14, FR-39 (new), NFR-3, `web/css/styles.css`, `web/js/config/behaviors.js`, `web/js/screens/logging.js`, `web/js/event-editor.js`, `web/js/trips.js`, specs/009-bigger-text-other-popup.md

---

## D-010 — Map of sightings, and locations for Happywhale (spec 008) (2026-12-20)
**Resolves:** — (owner request; revisits D-002's "no libraries" and D-004's "no coordinates shown")
**Decision:**
- **Leaflet 1.9.4** (BSD-2-Clause) draws the map. It is copied unchanged into `web/vendor/leaflet/`, so there is still no build step and no npm runtime dependency, and it loads only when a map opens. *Not chosen:* our own pan-and-zoom code; Google or Apple Maps (an account and a key).
- **Map pictures from OpenStreetMap**, with its "© OpenStreetMap" credit on the map. They need signal: offline, the pins show on a plain background with "The map needs signal. Your pins are still here." Pictures aren't saved in advance (OpenStreetMap's rules don't allow it).
- **Privacy (NFR-6):** while a map is open, OpenStreetMap can tell roughly which area is on screen. No trips, sightings or notes are sent.
- **Show on map** on the trip list (the trips it shows, following **Starred only**) and on trip detail (that trip; outlined, under the sightings, so **Done** stays the main button). Only shown when a sighting has a location.
- **Pins:** sightings of the same trip, within **250 m** of the group's first sighting and at most **20 minutes** after its last, share a pin, which sits at the first sighting and shows the count. Groups never mix trips. These numbers are a starting point: the owner expects to adjust them once real trip data comes in. They live in `GROUPING` in `web/js/config/map.js`.
- **30 trip colors** (owner), in date order, starting again after the 30th: 10 hues in light, medium and dark shades, ordered so trips next to each other in date differ in both (agent proposal). Each pin number is white or near-black, whichever reads better (at least 4.5:1). Tapping a pin names the trip, so color is never the only cue.
- **Locations on trip detail** (revisits D-004): each sighting row shows "Lat 20.79123, Long -156.51234", decimal degrees to 5 places, read-only, for entering sightings on Happywhale. The edit sheet still shows no location, and locations still can't be edited. No **Copy** button. The tour operator isn't shown: there is only one.
- **Revision 2** (owner): each trip card with a location gets a small **Show on map** button in its corner, opening that trip's map, with **‹ Back** returning to the list. The pin panel lists each sighting on its own line, oldest first, with its time as on trip detail ("10:12:34 AM · Breach"), replacing the time range and behavior summary. A long list scrolls, with **Open trip** at the end.
**Rationale:** Owner, 2026-12-20: "Yes for all unanswered: 5. Let's make it 30 colors. These users will take at least 20 trips and it would be great if it was still distinguishable. With that the approach is approved." Revision 2: "I would also like a Show on Map button for each trip individually and each behavior should include a timestamp" (on each trip card; in the pin panel), then "approved".
**Affects:** FR-21, FR-22, FR-23, FR-24, FR-36 – FR-38 (new), NFR-1, NFR-5, NFR-6, REQUIREMENTS.md overview, CLAUDE.md, `web/vendor/leaflet/`, `web/js/config/map.js`, `web/js/screens/map.js`, `web/js/screens/review.js`, `web/js/trips.js`, `web/js/app.js`, `web/sw.js`, specs/008-map-view.md

---

## D-009 — Trip notes, a star, and Starred only (spec 007) (2026-12-20)
**Resolves:** — (owner request from user feedback)
**Decision:**
- **One star per trip, on or off** (Q1). *Not chosen:* a 1–5 rating.
- **Trip notes**, optional, up to **1,000 characters** (Q6).
- After **End trip**, Home opens with a **Trip ended** panel: **☆ Star this trip**, **Trip notes (optional)** and **Done** (Q2). The trip is already ended and saved, so **Done** right away skips both. **End & start new** and **End & continue** don't show it (Q5).
- Both can be changed any time on trip detail, under the crew, and save automatically.
- Trip cards show the ★ and the first line of the notes, as well as the time, crew and sighting count (Q3). Starred trips don't move to the top (Q4).
- **Done on trip detail** (revision 2): a big **Done** button, "Back to Home" under it, is the main button at the bottom of trip detail, so she isn't drawn to **Continue trip**. **Continue trip** (or **Resume logging**) stays under it, outlined, then **Delete trip**. **‹ Back** stays at the top and still goes to the trip list. Done opens Home in place of the trip, so the phone's Back from Home returns to the trip list (Q9 – Q12).
- **Starred only** (owner request): a toggle under the trip list's title filters the selected year. It stays on when changing year and coming back from a trip, and starts off whenever Review opens from Home. A year with none says "No starred trips in YYYY" and offers **Show all trips** (Q8, agent proposal approved with the spec).
**Rationale:** Owner, 2026-12-20: "I would like to put a starred only filter in the review page", and answers 1–7 on spec 007, "With those changes I call the scope approved". Revision 2, after trying the PR preview: "The user is encouraged to click Continue Trip … I would like to add a button that clearly states the user is done and that it brings you back to the home screen", then "approved". One star is a single easy choice for the main user, and serves the goal of finding trips worth reviewing.
**Affects:** FR-17, FR-21 – FR-24, FR-34 and FR-35 (new), REQUIREMENTS.md §4, `web/js/trip-extras.js`, `web/js/screens/home.js`, `web/js/screens/logging.js`, `web/js/screens/review.js`, `web/js/db.js`, `web/js/trips.js`, specs/007-trip-notes-rating.md

---

## D-008 — One shared logbook, one password, one trip in progress per phone (spec 003 revision 2) (2026-12-20)
**Resolves:** — (owner request during Firebase setup; amends D-004 and D-007)
**Decision:**
- **One shared logbook.** Every signed-in phone sees and can edit or delete every trip. Edits to the same record: the newer one wins, as before.
- **One shared password** (option B). The app signs in as one Firebase account, `logbook@whale-watch-log.firebaseapp.com`, and the Backup screen asks only for its password. *Not chosen:* A, no password, because the app's address and code are public, so anyone could read, change or delete trips. *Not chosen:* C, a username for each person: the same protection with more to set up and type.
- **One trip in progress on each phone** (Q16), so two people can log at the same time. A trip records the phone that started or last continued it (`phoneId`). Trips from before have none and count as every phone's.
- **Another phone's trip in progress** shows in Review with **Continue trip**, which moves it to this phone (Q17). This also rescues a trip left running on a lost phone.
- **No "logged by" label** (Q18): Captain and Mate already show on each trip.
**Rationale:** Owner, 2026-12-20: "What if I want users to be able to see and edit each others trips?", then "Let's do option B", then "Q16: correct. Q17 correct. Q18: correct".
**Affects:** FR-2, FR-30, FR-32, NFR-4, NFR-6, REQUIREMENTS.md overview and §4, DEV_SETUP §5, CLAUDE.md rule 6, `web/js/config/cloud.js`, `web/js/db.js`, `web/js/trips.js`, `web/js/screens/backup.js`, `web/js/screens/review.js`, `firebase/firestore.rules`, specs/003-remote-sync.md

---

## D-007 — Cloud backup with Firebase (spec 003) (2026-12-19)
**Resolves:** — (owner request; replaces the unapproved Supabase draft of spec 003)
**Decision:**
- Trips are backed up to **Firebase** (Google Cloud): Firestore for the data, Firebase Authentication for sign-in, on the free Spark plan. *Not chosen:* AWS (more pieces, a card, a server program to keep up) and Supabase (free projects pause after a week unused).
- The app **stays on GitHub Pages**. Trips go straight from the phone to Firebase.
- **Signing in is optional** (owner). The app works fully without it, as before.
- One account per person, **created by the owner**. Sign-ups are off, and the database rules accept only listed accounts. Sign-in is email + password, once per phone. *Amended by D-008: one shared logbook account, password only.*
- **GPS locations are saved online too** (owner).
- Home gets one small line under its buttons, and nothing else changes on her screens. The words: "Back up trips", "✓ Trips saved online", "Trips will save online when there's signal".
- Deletes go online as deletes. Signing out takes a second tap that says how many changes aren't online yet, and trips stay on the phone.
- PR previews and dev copies save to separate test areas.
- **No Firebase library** (D-002 still holds): plain `fetch` calls to the REST APIs. No new test tools: a pretend Firebase in `tests/helpers/`. The owner checks the access rules once in the Rules Playground.
**Rationale:** Owner, 2026-12-19: "This all sounds good", plus answers to spec 003 Q6 (sign-in optional) and Q9 (save GPS online). Firebase matches the owner's Google Cloud preference, never pauses, needs no card or server, and costs nothing at 1–2 users.
**Affects:** FR-25, FR-30 – FR-33 (new), NFR-6, REQUIREMENTS.md overview and §4, DEV_SETUP §5, `web/js/cloud/`, `web/js/config/cloud.js`, `web/js/screens/backup.js`, `firebase/firestore.rules`, specs/003-remote-sync.md

---

## D-006 — Real time slots, captain and mate, behavior grid (spec 006) (2026-12-19)
**Resolves:** OQ-1, OQ-2
**Decision:**
- OQ-2: Kai leaves at 7:30, 9:50, 12:20, 2:40 and 5:00; Aloha at 7:00, 9:20, 11:50, 2:10 and **4:00** (confirmed). The lists stay hard-coded in `web/js/config/boats.js`.
- OQ-1: the 12 behaviors, in grid order: Breach, Spyhop / Pec slap, Tail slap / Chin slap, Peduncle throw / Fluke-up dive, Comp pod / Mother, Calf / Escort, Other.
- Comp pod and Chin slap are renames of the same behaviors, so old sightings show the new names. Escort, Calf and Mother are new behaviors: old Blow, Logging (resting) and Mother & calf sightings keep those names.
- Colors: Breach red, Spyhop green, Comp pod orange, Mother, Calf and Escort one shared purple, the rest dark blue. Labels stay, so color is never the only cue.
- The logging screen gets larger buttons and text, accepting that fewer recent sightings fit under the grid.
- Captain and mate: an optional step after picking a time, with one captain and one mate per trip. All boats share one list of each, and **Other…** takes a typed name. The crew shows on trip cards and trip detail, and can be changed on trip detail but not on the logging screen. Nothing is remembered from the last trip.
**Rationale:** Owner answers on spec 006: 4:00 PM is right, crew is chosen after the time, all boats share the crew lists. The other proposals were approved as written.
**Affects:** FR-4 – FR-6, FR-9, FR-10, FR-11, FR-22, FR-29 (new), NFR-3, REQUIREMENTS.md §4, `web/js/config/`, specs/006-times-captain-behaviors.md

---

## D-005 — Stop tracking the archived iOS scaffold (2026-12-19)
**Resolves:** — (owner direction)
**Decision:** `archive/` is in `.gitignore` and no longer tracked. The spec 001 SwiftUI scaffold that D-002 archived there leaves the repo. It stays in the Git history (any commit before this one), and a local `archive/` folder is simply ignored.
**Rationale:** Owner request. The native app was superseded by the web app (D-002), and the tracked Xcode files showed up as noise in `git status`.
**Affects:** `.gitignore`, README.md, DEV_SETUP.md, REQUIREMENTS.md (out of scope note)

---

## D-004 — Review trips (spec 005) (2026-12-19)
**Resolves:** OQ-4, OQ-9, OQ-7 (trips)
**Decision:**
- OQ-4: a trip card shows boat, date, start time, sighting count, and an "In progress" badge for an unfinished trip.
- OQ-9: a year dropdown lists the current year plus every year with trips, newest first, defaulting to the current year. No "All years" in v1. An empty year shows "No trips in YYYY" and a Log a trip button.
- OQ-7 (trips): a trip can be deleted from trip detail with a confirming second tap, including an in-progress one. It is a soft delete of the trip and its sightings. **Owner: deletes can be undone.** An Undo bar on the trip list, with no timer, restores the trip and the sightings deleted with it, until another screen opens. There is no "Recently deleted" list in v1.
- Trip detail lists sightings oldest first, as full-width rows (time, behavior, note, 📍 marker).
- **Owner: no coordinates are shown when editing a sighting, and GPS locations can't be edited.** Locations are left to a later map-view feature.
- Continuing a trip while another is in progress asks "End & continue" or Cancel. Only one trip is ever in progress. *Amended by D-008: one trip in progress on each phone.*
**Rationale:** Owner answers on spec 005 (undo, no coordinates or GPS edits); the remaining proposals were approved as written.
**Affects:** FR-19 – FR-24, FR-28 (new), FR-27, REQUIREMENTS.md §4, specs/005-review-trips.md

---

## D-003 — Trip setup & live logging behavior (spec 004) (2026-12-19)
**Resolves:** OQ-3, OQ-6, OQ-8, OQ-10; OQ-7 in part (events only)
**Decision:**
- OQ-3: an event records behavior, timestamp, optional note, and latitude/longitude. Nothing else.
- OQ-6: no duplicate-trip cue. Duplicates are created silently (FR-8).
- OQ-7 (events): an event can be deleted from its edit sheet with one confirming tap. Deletes are soft (`deletedAt`). Trip deletion stays open (OQ-7).
- OQ-8: event timestamps aren't editable. Use the note.
- OQ-10: request persistent storage when a trip starts, and show a dismissible "Add to Home Screen" banner when the app runs in a browser tab.
- At most one in-progress trip. Tapping Log a trip during one asks "End & start new" or "Resume instead".
- Location permission is requested when a trip starts. Each event uses the latest GPS fix if it's at most 30 s old, otherwise null.
- The screen is kept awake on the logging screen (Screen Wake Lock, where supported).
- OQ-1/OQ-2 remain open: placeholder behaviors and time slots ship in `web/js/config/` until the owner provides real ones.
- Testing: a two-stage UX protocol. Stage 1 is `npm run check`: unit tests plus Playwright flows, run locally in Chrome with iPhone emulation and in CI in WebKit + Chromium. Stage 2 is a real-phone test on a per-PR GitHub Pages preview (`rossjrw/pr-preview-action`). The live site moves to the `gh-pages` branch root.
- Previews get their own IndexedDB database and scoped service-worker caches.
**Rationale:** Owner approved spec 004 with its default answers and asked for a fast validation loop plus a real-device test without merging. Soft deletes and UUIDs keep spec 003 (sync) free of migrations.
**Affects:** FR-2, FR-3 – FR-18, FR-25 – FR-27, NFR-1 – NFR-4, REQUIREMENTS.md §4, DEV_SETUP.md, specs/004-trip-setup-live-logging.md, specs/003-remote-sync.md (later rewritten, D-007)

## D-002 — Switch platform from native iOS to mobile web app (2026-12-19)
**Resolves:** — (owner direction; supersedes D-001)
**Decision:** Build Whale Watch Log as a mobile web app (installable PWA) that runs in a phone browser instead of a native SwiftUI iPhone app. Plain HTML/CSS/JavaScript in `web/` with no framework and no build step; a service worker caches the app shell for offline use; a GitHub Pages workflow publishes it over HTTPS for real-device testing. The spec 001 iOS scaffold (Xcode project + its DEV_SETUP) is archived unchanged in `archive/ios/`.
**Rationale:** Owner decision. Side benefits: no Apple signing, 7-day re-install limit, or Xcode-version constraints (the reason for D-001's iOS 16 floor); testers install from a URL; works on Android too. Framework-free keeps the scaffold tiny and dependency-free. Revisit (e.g. adopt a framework/bundler) when a spec's UI complexity justifies it.
**Trade-offs accepted:** iOS Safari can evict website storage after ~7 days of non-use unless installed to the Home Screen (tracked as OQ-10); geolocation and service workers require HTTPS; no App Store presence.
**Affects:** NFR-1, NFR-3, NFR-5, NFR-6, FR-25, FR-26, FR-27, REQUIREMENTS.md overview, DEV_SETUP.md, specs/001-home-screen-emulations.md, specs/002-web-app-platform-switch.md

## D-001 — Tech stack for spec 001 (2026-09-19) — *Superseded by D-002*
**Resolves:** OQ-5
**Decision:** Swift + SwiftUI, iOS 16+ deployment target (lowered from the originally proposed 17+), iPhone only, portrait only. Local persistence framework (SwiftData vs. Core Data) deferred until a spec introduces the data model.
**Rationale:** The dev machine only has Xcode 14.0.1 / iOS 16 SDK and no CI exists to build with a newer toolchain, so 17+ isn't buildable/verifiable here. Owner confirmed the first real user is on iOS 18 and others 20+, so this is a build-toolchain constraint, not a user-facing one. No dependency fallout: SwiftData (iOS 17+ only) was already deferred, so nothing currently in scope requires 17+.
**Affects:** FR-1, NFR-5, specs/001-home-screen-emulations.md, whale-watch-docs/REQUIREMENTS.md

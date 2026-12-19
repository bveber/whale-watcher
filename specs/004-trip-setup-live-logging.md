# Spec 004 — Trip setup and live logging

| | |
|---|---|
| **Status** | Done (merged in PR #2) |
| **Type** | Feature |
| **Branch** | `004-trip-setup-live-logging-claude` |
| **Requirements touched** | FR-2, FR-3 – FR-18, FR-25, FR-26, FR-27, NFR-1, NFR-2, NFR-3, NFR-4 |
| **Owner request (verbatim)** | "Lets actually create a new branch and start working on Trip setup and live logging" · follow-up: "I would also like to identify the mast rapid ux testing protocol to quickly validate basic functionality followed by another ux test via github pages that doesn't require a merge to master." |

## 1. Interpretation

Make **Log a trip** work end to end: choose a boat and start time, then log whale behaviors with one tap each during the trip, all saved on the phone. After this ships:

- **Log a trip** opens boat selection: **Kai**, **Aloha** or **Other** (FR-3).
  - Kai or Aloha → choose one of that boat's preset start times (FR-4, FR-5).
  - Other → type a boat name and pick a time on the iPhone's wheel picker (FR-6).
  - The date is always today's, from the phone (FR-7). Duplicate trips are allowed (FR-8). Confirming creates the trip and opens logging (FR-9).
- The **logging screen** shows a 6×2 grid of 12 behavior buttons (FR-10). Their labels and order come from a single config file (FR-11).
- **One tap logs an event** with the behavior, the time and, if available, the GPS position (FR-12, FR-13, FR-27). The event appears at the top of the list below the grid within 500 ms (FR-14, NFR-2).
- Tapping an event in the list opens an **edit sheet**, where you can add or edit a note, change the behavior, or delete it (FR-15, FR-16; delete per Q6).
- **End trip** asks for one confirming tap, then returns home (FR-17, FR-18).
- **Everything is saved on the phone as it happens**, and survives closing the app, crashes and restarts (FR-25, FR-26, NFR-4).
- If a trip is still in progress (for example, the app was closed mid-trip), the home screen shows **Resume trip** above the two main buttons (FR-2).

### Out of scope
- Review screens and continuing an ended trip (FR-19 – FR-24): next spec.
- Cloud backup and sign-in (spec 003). The data layer here is built to be sync-ready, so spec 003 shrinks to adding sync (see Q10).
- Editing an event's time (OQ-8 assumption: not in v1).
- Visual polish beyond clear, large, sunlight-friendly controls.

## 2. Open questions / assumptions

| # | Question | Proposed assumption if unanswered | Owner answer |
|---|----------|-----------------------------------|--------------|
| 1 | **OQ-1: the 12 behaviors, their order, and the grid's orientation.** | **6 rows × 2 columns.** The labels below are **placeholders for you to replace** (common humpback behaviors), living in one file, `web/js/config/behaviors.js`. In grid order, left then right, top to bottom: Blow · Breach · Pec slap · Tail slap · Fluke-up dive · Spyhop · Head lunge · Peduncle throw · Logging (resting) · Competition pod · Mother & calf · Other. | Placeholders approved for now; real values still to come |
| 2 | **OQ-2: Kai's and Aloha's preset start times.** Same list for both? Hard-coded, or editable in the app? | **Placeholders**, hard-coded in `web/js/config/boats.js`, the same for both boats until you give real ones: 07:00 · 09:30 · 12:00 · 14:30. Editing them in the app is not in v1. | Placeholders approved for now; real values still to come |
| 3 | **OQ-3: what each event records.** | Behavior, timestamp, optional note, and latitude/longitude (FR-27). Nothing else (no whale count or side of boat). | Approved as proposed |
| 4 | **OQ-6: a hint when a duplicate trip is created.** | **No hint** in this spec. Duplicates are created silently (FR-8). A "continue it instead?" shortcut fits better with Review in the next spec. | Approved as proposed |
| 5 | **Starting a new trip while one is in progress.** FR-2 shows Resume, but what if you tap **Log a trip** anyway? | Allowed. A sheet asks **"End the current Kai 09:30 trip and start a new one?"** with two choices: "End & start new" or "Resume instead". At most one trip is in progress at a time. This never forces a path (FR-20). | Approved as proposed |
| 6 | **OQ-7: deleting events.** | **Event delete: yes**, in the edit sheet, with one confirming tap. An accidental extra tap is the most common mistake, and changing its behavior (FR-16) doesn't fix that. A deleted event is only marked deleted (`deletedAt`), not removed, so cloud sync can handle it later. Deleting trips waits for Review. | Approved as proposed |
| 7 | **When does the app ask for location permission?** | When the trip is confirmed (the setup screen says why). While logging, the app keeps a fresh GPS fix in the background, and each tap uses the latest fix **if it's under 30 seconds old**; otherwise the coordinates are left empty (FR-27: never wait, never backfill). If permission is denied, logging works the same, without coordinates, and a one-line note says so. | Approved as proposed |
| 8 | **Keep the screen awake while logging?** | **Yes**, while the logging screen is open, so you don't have to unlock the phone between sightings. This uses the browser's Screen Wake Lock feature and costs some battery. If the phone doesn't support it, nothing happens. | Approved as proposed |
| 9 | **OQ-10: the risk that Safari deletes the app's saved data** becomes real now that trips are saved. | Do both of OQ-10's assumed measures: on the first trip, ask the browser to keep the data permanently, and if the app is running in a Safari tab rather than from the Home Screen, show a dismissible banner: "Add to Home Screen to keep your trips safe." | Approved as proposed |
| 10 | **Order relative to spec 003** (remote sync). | **This spec goes first** and builds the on-phone data layer, with the sync-ready fields from spec 003 (UUIDs, `updatedAt`, `deletedAt`). Spec 003 is then cut down to sign-in + sync, and its storage tasks move here. | Approved as proposed |
| 11 | **Testing the storage code.** | Add the **first development-only dependency**, `fake-indexeddb`, so `npm test` can run the real storage code in Node, including "data survives a restart" checks. The app itself still has no dependencies or build step. | Approved as proposed |

## 3. Technical details

### UI / navigation
A hash router (`#/…`) swaps screens inside `index.html`, so it works on GitHub Pages and offline, and the Back button works. Screens are rendered by small ES modules in `web/js/screens/`.

| Route | Screen |
|---|---|
| `#/` | Home: **Resume trip** (when one is in progress) + **Log a trip** + **Review** (Review is still a placeholder) |
| `#/setup` | Boat selection: three large buttons, Kai / Aloha / Other |
| `#/setup/kai`, `#/setup/aloha` | That boat's start times as large buttons; tapping one creates the trip |
| `#/setup/other` | Boat name field + `<input type="time">` (iOS shows a native wheel; FR-6) + **Start trip** (disabled until a name is entered) |
| `#/trip/:id` | Logging screen (below) |

**Logging screen** (portrait, one-handed):
- A header with the boat name and start time, plus a small **End trip** button.
- The 6×2 behavior grid takes up most of the screen. Every button is at least 64px tall (NFR-3 asks for at least 44px), with bold, high-contrast labels. Each tap flashes the button briefly for confirmation, since iPhones don't support vibration from websites.
- Below the grid, a scrolling event list, newest first: behavior, time as HH:MM:SS, a 📍 when a GPS position was captured, and a ✎ when there's a note. Tapping a row opens the edit sheet.
- **Edit sheet** (`<dialog>`): a clear **‹ Back** button, a behavior picker that reuses the same 12 labels, a note field, and **Delete sighting** (tap twice to confirm). *Owner change, 2026-12-19:* there's no Save button, because every change saves automatically.
  - Changing the behavior saves immediately. The note saves 300 ms after the last keystroke, and also on Back, when the field loses focus, and when the app is backgrounded.
  - A "Saved ✓" status confirms each save. Saves are chained, so they're written in order.
  - The sheet also closes on the phone/browser Back gesture (it pushes a history entry, so Back doesn't leave the trip) and on a tap on the backdrop.
- **End trip** asks for confirmation inline: the button turns into "Tap again to end trip" for 3 seconds (FR-18: one extra tap).

### Data model (IndexedDB database `whale-watch-log`, version 1)
- **trips**: `id` (from `crypto.randomUUID()`), `boatName`, `startTime` (ISO date-time; today's date plus the chosen time), `createdAt`, `endedAt` (empty until ended), `status` (`inProgress` or `ended`), `updatedAt`, `deletedAt`. Indexed by `status`.
- **events**: `id`, `tripId`, `behaviorType` (a stable key such as `breach`, not the display label, so renaming a label doesn't change old data), `timestamp`, `latitude`, `longitude`, `note`, `createdAt`, `updatedAt`, `deletedAt`. Indexed by `tripId` and timestamp.
- Spec 003 later adds `userId` and the upload queue through a version-2 upgrade. No data migration is needed.
- **Config files:**
  - `behaviors.js`: an ordered list of `{ key, label }`. Grid position is just the order in the list (FR-11).
  - `boats.js`: `{ kai: { name: "Kai", slots: [...] }, aloha: {...} }`.
  - A unit test checks there are exactly 12 behaviors and that their keys are unique.

### Logic & edge cases
- **One tap → one event (FR-12, NFR-2, NFR-4):** the tap handler builds the event, writes it in one IndexedDB transaction, and adds it to the list once the write is committed (a few ms). There's no debounce, so two fast taps make two events. The location lookup is synchronous (it reads the last saved fix), so it never delays the write.
- **Crash or close mid-trip (FR-26):** nothing lives only in memory. On launch, the home screen asks storage for any `inProgress` trip and shows Resume.
- **App reopened directly on `#/trip/:id` for a trip that has ended:** go to home, since continuing an ended trip is a Review feature.
- **The trip's start time is the scheduled slot.** It is not when the button was tapped (FR-4 to FR-7). Events use the device clock at the moment of the tap (FR-13).
- **Trip setup on a "midnight" trip:** if the chosen time is after now on today's date, that's fine. The date is always today (FR-7).
- **Offline (NFR-1):** nothing touches the network. New modules get added to the service worker's precache list, and its cache version is bumped.

### UX testing protocol (owner follow-up request)

There are two stages. The quick stage runs on every change; the phone stage runs on a real device before merging.

**Stage 1: rapid validation (about 1 minute, no phone, no human clicking).** `npm run check` runs:
1. `npm test`: unit tests for logic, config and the data layer (a few seconds).
2. `npm run test:e2e`: **Playwright** opens the app at iPhone screen size with a faked GPS position and clicks through the core flow: start a Kai trip → log 3 behaviors → edit one and delete one → reload mid-trip → Resume → End trip. It also covers the Other boat, the "trip already in progress" sheet and denied location.
   - Locally it drives the installed Chrome with iPhone emulation, because current Playwright doesn't support WebKit on macOS 12.
   - GitHub CI runs the same tests in **real WebKit** (Safari's engine) and Chromium on every PR.
3. Optional, about 2 minutes: the same flow by hand in the iOS Simulator, to check the native time wheel and how taps feel.

**Stage 2: real-phone test on GitHub Pages, without merging.**
- Every PR automatically gets a **preview deploy** at `https://bveber.github.io/whale-watcher/pr-preview/pr-<N>/`. It uses `rossjrw/pr-preview-action@v1` and posts a sticky PR comment with the link and a QR code: scan it with your phone from the PR page.
- The preview updates on every push and is removed when the PR closes. It's HTTPS, so real GPS, offline mode, the screen wake lock and Add to Home Screen all work.
- Then run a 10-minute checklist on the phone (in DEV_SETUP), ideally once outdoors in sunlight.
- The live site moves to the root of the same `gh-pages` branch. A main-branch deploy uses `JamesIves/github-pages-deploy-action` with `clean-exclude: pr-preview/`, so deploys don't wipe previews.
- **Requires a one-time owner settings change:** Settings → Pages → Source: *Deploy from a branch* → `gh-pages` / root. If the workflows can't push, also set Settings → Actions → Workflow permissions to "Read and write".

**Keeping previews separate from the live app** (they share the `bveber.github.io` origin):
- The saved-trips database name is derived from the path, so a preview never touches the live app's trips.
- Each service worker's cache names include its own scope, and the live site's service worker ignores `pr-preview/` URLs, so it can't serve the live app in place of a preview.

### Testing approach
- **Unit (`node:test` + `fake-indexeddb`):**
  - Config checks: 12 behaviors, unique keys, boats have slots.
  - Creating a trip from a slot or from Other gives the right `startTime` for today.
  - An event is saved with coordinates when the GPS fix is fresh, and with empty coordinates when it's stale or there's no permission.
  - The event list is newest first and excludes deleted events.
  - Ending a trip.
  - Finding the in-progress trip after the database is reopened (a simulated restart).
  - Starting a new trip ends the previous one.
- Extend the existing smoke tests: every precached file exists.
- **Manual on an iPhone (owner):**
  - Trip setup works for all three boats, including the wheel picker for Other.
  - Rapid taps each log an event.
  - Swiping the app closed mid-trip and reopening shows Resume with all events intact.
  - In airplane mode, logging still works without coordinates.
  - Denying location still lets you log.
  - The screen stays awake while logging.
  - End trip needs exactly one extra tap.

## 4. Task list

- [x] Hash router and screen-module structure; update the service worker's precache list and cache version
- [x] Config modules `behaviors.js` and `boats.js` (placeholders per Q1/Q2) + validation tests (FR-11)
- [x] IndexedDB data layer (trips, events; sync-ready fields) + `fake-indexeddb` tests (FR-25, NFR-4)
- [x] Boat selection, preset-time and Other screens; trip creation (FR-3 – FR-9)
- [x] Location service: permission when the trip starts, a background GPS fix, the 30-second freshness rule (FR-27)
- [x] Logging screen: behavior grid, one-tap events, event list (FR-10, FR-12 – FR-14, NFR-2, NFR-3)
- [x] Edit sheet: note, change behavior, delete (FR-15, FR-16, Q6)
- [x] End trip with an inline confirmation (FR-17, FR-18); keep the screen awake while logging (Q8)
- [x] Home: Resume trip, and the "trip already in progress" sheet (FR-2, Q5)
- [x] OQ-10 measures: request persistent storage; Add to Home Screen banner (Q9)
- [x] Docs: record the OQ answers in `DECISIONS.md`; update `OPEN_QUESTIONS.md`, `REQUIREMENTS.md` (data model: behavior keys, `deletedAt`), DEV_SETUP (where the config files are); move spec 003's storage tasks here (Q10)
- [x] Stage 1 protocol: Playwright e2e flow tests + `npm run check`; CI workflow running WebKit + Chromium on PRs
- [x] Stage 2 protocol: PR preview workflow; main deploy moves to the `gh-pages` branch; preview/live isolation (database name, service-worker scope); real-phone checklist in DEV_SETUP
- [ ] Manual iPhone checklist on the PR preview (owner) — owner tested the basic flow locally (create trip, log events, end trip); real-phone checklist still open
- [x] Raise PR referencing this spec and the FR/NFR IDs (PR #2)

### Owner changes during testing

- **Edit sheet:** add a clear Back button, and save changes automatically (see UI / navigation above). Covered by e2e tests: "sighting edits save automatically and survive a reload" and "the edit sheet closes with Back, the phone's back gesture, or a backdrop tap".
- **Developer experience:** `npm run dev` for live reload while iterating locally (DEV_SETUP §2).

### Bugs found in owner testing

- **Tapping a start time did nothing over the dev server's Wi-Fi URL (plain HTTP).**
  - *Cause:* `crypto.randomUUID()` only exists on HTTPS/localhost pages, so creating the trip threw an error, and the slot button swallowed it silently.
  - *Fix:* IDs fall back to `crypto.getRandomValues()`. Setup screens now show any error instead of doing nothing. On insecure pages the GPS status explains that HTTPS is needed.
  - *Regression tests:* `newId` unit test, plus e2e "on a plain-HTTP page" tests.

## 5. Approval

- Owner approval: ☑ Scope approved with default answers, placeholders for OQ-1 and OQ-2 (2026-12-19). UX testing protocol added at the owner's request the same day.

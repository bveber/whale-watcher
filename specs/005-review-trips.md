# Spec 005 — Review trips

| | |
|---|---|
| **Status** | Done (merged in PR #3) |
| **Type** | Feature |
| **Branch** | `005-review-trips-claude` |
| **Requirements touched** | FR-19, FR-20, FR-21, FR-22, FR-23, FR-24, FR-28 (new: delete/undo trips), FR-27 (no GPS edits); reuses FR-15, FR-16 |
| **Owner request (verbatim)** | "I merged. Can you create a new spec for being able to review trips and create a new branch" · context: "I tested the basic functionality, created a trip, created interaction events and ended the trip. But now I can't review them." |

## 1. Interpretation

Make the **Review** button on Home work, so trips logged with spec 004 can be looked back at, corrected, continued or deleted. After this ships:

- **Review** opens a list of **trip cards** for one year, newest first. It defaults to the current year, and a control switches years (FR-21).
- Each card shows the **boat, date, start time and number of sightings**, plus an **"In progress"** badge on an unfinished trip (FR-22, OQ-4).
- Tapping a card opens **trip detail**, with every sighting in order: time, behavior, and note if any (FR-23).
- From trip detail you can:
  - **Edit a sighting** with the same sheet as the logging screen: change the behavior, add a note, or delete it, with **‹ Back** and automatic saving (FR-24, FR-15, FR-16).
  - **Continue trip** on an ended trip. It reopens on the logging screen and new sightings are added to it (FR-19, FR-24). Continuing is never forced: starting a new trip is always still possible (FR-20).
  - **Resume logging** on an in-progress trip.
  - **Delete trip**, with a confirming second tap. Afterwards an **Undo** bar on the trip list brings it back with its sightings (Q5).
- Trips logged before this ships appear automatically: they're already saved on the device (spec 004).

### Out of scope
- Map view of sighting locations, and export/sharing (v2). Coordinates aren't shown anywhere in this spec; the map feature will cover them (Q7).
- Editing a trip's boat or start time, or a sighting's timestamp (OQ-8: not in v1).
- Editing a sighting's GPS location (owner, 2026-12-19). A location is recorded only at the moment of the tap (spec 004), and nothing in the app can change or clear it afterwards.
- Search, or filtering by boat or behavior.
- Cloud backup (spec 003). Review shows only trips stored in *this* browser at *this* address. PR previews, the live site and `localhost` each keep separate trips (DEV_SETUP §3.5).

## 2. Open questions / assumptions

| # | Question | Proposed assumption if unanswered | Owner answer / decision |
|---|----------|-----------------------------------|--------------|
| 1 | **OQ-4: what's on a trip card?** | Boat name (large), date ("Sat, Dec 19"), start time, number of sightings, and an **In progress** badge when the trip hasn't ended. Nothing else, such as the most frequent behavior or the duration. | Approved as proposed |
| 2 | **OQ-9: the year control, "All years", and empty years.** | A **year dropdown** at the top, listing the current year plus every year that has trips, newest first. It defaults to the current year. **No "All years"** in v1. A year with no trips shows "No trips in 2026" with a **Log a trip** button. | Approved as proposed |
| 3 | **Sighting order in trip detail** | **Oldest first**, so the trip reads as a timeline. Live logging stays newest first. | Approved as proposed |
| 4 | **"Table" layout on a phone (FR-23)** | Full-width rows, not a grid of columns: **time** on the left; **behavior** in bold with the **note** under it in smaller text; 📍 when a location was saved. Four real columns would be cramped at phone width. | Approved as proposed |
| 5 | **OQ-7 (rest): deleting whole trips** | *Original proposal:* yes, from trip detail, with two taps; no undo. | **Owner, 2026-12-19: yes, and a deleted trip can be undone.** Delete it from trip detail with a confirming second tap, as for sightings. An in-progress trip can be deleted too. The trip and its sightings are marked deleted (soft delete, ready for sync), not erased. *Agent proposal for the undo:* after deleting, the app returns to the trip list and shows a bar: "Deleted Kai · 9:30 AM · **Undo**". The bar has no timer, and it stays until you open another screen. Undo restores the trip and the sightings removed with it. There's no "Recently deleted" list in v1. |
| 6 | **Continuing a trip while another is in progress** | Same rule as spec 004 Q5, with one trip in progress at a time. A sheet asks "End the current Kai · 9:30 AM trip and continue this one?" with the choices **End & continue** or **Cancel**. | Approved as proposed |
| 7 | **Show coordinates when editing a sighting from Review?** | *Original proposal:* yes, as a read-only line in the edit sheet. | **Owner, 2026-12-19: no.** No coordinates in the edit sheet, which stays exactly as in spec 004. A later map-view feature will handle locations. The small 📍 marker on a row (Q4), which only shows that a location was saved, stays. **GPS locations can't be edited** either (owner, 2026-12-19). |
| 8 | **Ended time on trip detail** | Show "Ended 11:42 AM" under the title, or "In progress". There's no duration calculation. | Approved as proposed |

## 3. Technical details

### UI / navigation

| Route | Screen |
|---|---|
| `#/review` | Trip list for the current year |
| `#/review/2025` | Trip list for a given year (the year sits in the URL, so Back returns to the same year) |
| `#/trips/:id` | Trip detail |
| `#/trip/:id` | Logging screen (unchanged; Continue/Resume navigate here) |

**Review list:**
- A header with **‹ Home**, the title "Trips", and the year dropdown.
- Cards are full-width buttons, newest first by start time.
- Card example: **Kai** / Sat, Dec 19 · 9:30 AM / 14 sightings, plus the *In progress* badge when it applies.
- Empty year: the message plus a **Log a trip** button.
- **Undo bar** (after a trip delete only): pinned to the bottom, "Deleted Kai · 9:30 AM" plus an **Undo** button. Undo restores the trip, the card reappears in place, and the bar goes away. The bar also goes away when you open another screen (Home, a trip, Log a trip). Switching year doesn't count as another screen.

**Trip detail:**
- A header with **‹ Back** (to the list) and the title "Kai · 9:30 AM", with the date and "Ended 11:42 AM" or "In progress" under it.
- The sighting rows (Q3, Q4). Tapping a row opens the shared edit sheet.
- Below the rows: **Continue trip** (ended trips) or **Resume logging** (in-progress trip), then **Delete trip** in red with a two-tap confirm. The second tap deletes the trip and returns to the list for that trip's year, with the Undo bar (Q5).
- No sightings: "No sightings were logged on this trip."

**Home:** **Review** navigates to `#/review`. The placeholder "coming soon" text is removed.

### Data model / storage
No schema change (database version stays 1). New `Store` methods in `web/js/db.js`:
- `listTrips()`: all trips that aren't deleted.
- `listAllEvents()`: used to count sightings per trip in a single read. The data is small, so one read is simpler than an index per trip.
- `continueTrip(id, now)`: in one transaction, end any other in-progress trip, then set this trip's `status: "inProgress"`, `endedAt: null` and `updatedAt` (FR-19).
- `deleteTrip(id, now)`: in one transaction, set `deletedAt = now` and `updatedAt = now` on the trip and on each of its sightings that isn't already deleted. All of them get the **same** `deletedAt`, so they can be undone as one group.
- `restoreTrip(id, now)`: in one transaction, clear `deletedAt` on the trip and on the sightings whose `deletedAt` equals the trip's, and set `updatedAt = now` on each. Sightings that were deleted one by one before the trip was deleted stay deleted. If the restored trip was in progress and another trip is in progress now, the restored trip comes back **ended** (`endedAt` = when it was deleted), so there's still only one trip in progress. The Undo bar disappears when you leave the list, so this shouldn't happen in practice; the check is just a safety net.

New pure helpers in `web/js/trips.js` (unit-tested):
- `tripYear(trip)`: the local year of `startTime`.
- `yearOptions(trips, now)`: the current year plus all years with trips, newest first.
- `tripsForYear(trips, year)`: newest first, by start time and then creation time.
- `countVisibleEvents(events)`: a map of trip ID to sighting count, excluding deleted sightings.
- `eventsOldestFirst(events)`.

### Shared edit sheet
Move `openEditor` out of `screens/logging.js` into a new `web/js/event-editor.js`, so the logging screen and trip detail share **one** implementation: auto-save, Back gesture and two-tap delete. The sheet's content doesn't change: no coordinates line, and no way to edit a location (Q7). The editor saves only `behaviorType`, `note` and `deletedAt`, and never writes `latitude` or `longitude`. The logging screen behaves exactly as now.

### Logic & edge cases
- **Year** comes from the trip's local start time. A trip started at 11:30 PM on Dec 31 belongs to that year.
- **Year in the URL that isn't a number, or `#/trips/<unknown or deleted id>`:** redirect to `#/review`.
- **Continue trip (FR-19):** after `continueTrip`, navigate to `#/trip/:id`. New sightings are added to it, and Home shows Resume as usual. Ending it again sets a new `endedAt`.
- **Deleting the in-progress trip:** Home's Resume button disappears, because `getActiveTrip()` ignores deleted trips. Undo brings it back as in progress, and Resume reappears.
- **Undo after a sighting was deleted on its own:** that sighting stays deleted. Only the sightings deleted with the trip come back (matching `deletedAt`).
- **Sync (spec 003):** restoring is an ordinary update (`deletedAt` cleared, newer `updatedAt`), so a later sync needs no special case.
- **Editing from detail on an ended trip** is allowed (FR-24) and uses the same automatic saving.
- **Offline (NFR-1):** everything is local. New modules are added to `PRECACHE_URLS`, and `CACHE_VERSION` is bumped.
- **Performance:** one read of trips and one read of events per Review screen. That's fine for thousands of sightings.

### Implementation notes (found while building)
- **`startTrip` no longer touches deleted trips.** It used to end every in-progress trip, deleted ones too. A deleted trip now stays exactly as deleted, so `restoreTrip` can see it was in progress and apply the "come back ended" safety net. There's no visible change.
- **‹ Back from trip detail** returns to the list entry you came from (marked in the browser history), so the phone's Back gesture and the button agree. Opened another way (a reload or a link), it goes to the list for the trip's year instead. The year dropdown replaces the history entry, so Back from the list goes to Home rather than through every year you viewed.
- **Log a trip** on an empty year uses the same code as Home, including the "a trip is in progress" sheet.
- **The Undo bar doesn't survive a reload,** which counts as leaving the screen.
- **E2E and GPS:** under Playwright's fake clock the fake GPS reading looks stale, so the location checks (📍 shown, no coordinates in the sheet) run in a separate test on the real clock.

### Testing approach
- **Unit (`npm test`):**
  - year options, filtering and order;
  - sighting counts that exclude deleted sightings;
  - oldest-first order;
  - editing a sighting (behavior, note) leaves its `latitude` and `longitude` unchanged, because GPS can't be edited;
  - `continueTrip`, which reopens a trip and ends the other in-progress one;
  - `deleteTrip`, which soft-deletes the trip and its sightings, which then disappear from lists, counts and `getActiveTrip`;
  - `restoreTrip`, which brings the trip and its sightings back but leaves sightings deleted earlier deleted, and which restores the trip as ended if another trip is in progress.
- **E2E (`npm run test:e2e`, Playwright's clock control to log trips "in 2025" and "in 2026"):**
  - Review lists the current year's trips newest first, with correct counts and badge;
  - the year dropdown switches to 2025, and an empty year shows the empty state;
  - Back from trip detail returns to the same year;
  - trip detail lists sightings oldest first with notes;
  - editing a sighting from detail auto-saves and survives a reload;
  - Continue trip reopens the trip, adds a sighting, and the count goes up;
  - continuing while another trip is in progress asks first;
  - Delete trip needs two taps and removes the trip from the list;
  - Undo brings it back with the same sighting count, and the bar goes away when you open another screen.
- **Real phone (PR preview, DEV_SETUP §3.5):** log a short trip, end it, then in Review: open it, edit a note, continue it, log one more sighting, end it, then delete a test trip and undo it.

## 4. Task list

- [x] Data layer: `listTrips`, `listAllEvents`, `continueTrip`, `deleteTrip`, `restoreTrip` + unit tests
- [x] Pure helpers: year options, filtering and sorting, counts, oldest-first + unit tests
- [x] Extract the shared edit sheet into `event-editor.js`, with the sheet's content unchanged (no coordinates, Q7) and the logging screen unchanged (e2e stays green)
- [x] Review list screen: year dropdown, cards, empty state; Home's Review button wired (FR-21, FR-22)
- [x] Trip detail screen: header, sighting rows, edit from detail (FR-23, FR-24)
- [x] Continue trip / Resume logging, with the in-progress check (FR-19, FR-20, Q6)
- [x] Delete trip with two-tap confirm, plus the Undo bar on the trip list (Q5)
- [x] Routes, precache list and cache version bump
- [x] E2E flows for Review (see Testing approach)
- [x] Docs: record answers in `DECISIONS.md` (D-004); remove OQ-4/OQ-7/OQ-9 from `OPEN_QUESTIONS.md`; update `REQUIREMENTS.md` (FR-22, FR-24, FR-27, new FR-28, §4)
- [ ] Manual real-phone check on the PR preview (owner)
- [x] Raise PR referencing this spec and FR-19 – FR-24, FR-28

## 5. Approval

- Owner approval: ☑ (2026-12-19)

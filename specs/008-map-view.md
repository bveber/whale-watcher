# Spec 008 — Map of sightings, and GPS locations for Happywhale

| | |
|---|---|
| **Status** | In Review (revision 2) |
| **Type** | Feature |
| **Branch** | `008-map-view-claude` |
| **Requirements touched** | FR-21 (**Show on map** on the trip list), FR-22 (revision 2: **Show on map** on each trip card), FR-23, FR-24 (locations and **Show on map** on trip detail), FR-36 (new: map of the trips in Review), FR-37 (new: pins grouped by trip, time and place; revision 2: the pin panel lists each sighting with its time), FR-38 (new: a sighting's location on trip detail), NFR-1 (map pictures need signal), NFR-6 (map pictures come from OpenStreetMap), REQUIREMENTS.md overview ("no map view"); revisits D-004 (no coordinates shown); D-002 (a new library) |
| **Owner request (verbatim)** | "I would like to implement the map view. I think it should be an option in the Review page. Each pin on the map should be grouped by trip, and some combination of time and location (with the goal of reducing pins in the event the boat is relatively stationary when a number of behaviors are recorded). Also, while reviewing past trips it would be great to see the GPS coordinates of each event. They don't need to be easily editable, but they will be useful to log in a 3rd-party site happywhale.com and they require pictures of whale tails and in addition to the images they expect the date, time, tour operator (this is silently assumed because only one operator is expected), the boat, optional description and the lat + long. Save this in a new spec file. We won't work on it yet, but most likely will in the next feature branch" · 2026-12-20: "I want to start working on this spec now. Please create a new branch and ensure this spec is still accurate" · 2026-12-20: "Yes for all unanswered: 5. Let's make it 30 colors. These users will take at least 20 trips and it would be great if it was still distinguishable. With that the approach is approved" · 2026-12-20, revision 2: "I would also like a Show on Map button for each trip individually and each behavior should include a timestamp", then, asked where: "On each trip card" and "In the map pin panel", then "approved" |

*History:* first drafted on 2026-12-19 as spec 007 (branch `007-map-view-claude`, never pushed). Renumbered to 008 on 2026-12-20, because spec 007 became trip notes and the star (PR #6). It was checked against the app after specs 003 and 007 merged: the shared logbook, **Starred only**, and the **Done** button on trip detail.

## 1. Interpretation

After this ships:

- **A map in Review.** The **Trips** list gets a **Show on map** button, under **☆ Starred only**. It opens a map of all the sightings from the trips the list is showing: the year being viewed (say 2026), and only starred trips when **★ Starred only** is on (Q9). Home → **Review** → **Show on map** is 2 taps.
- **Fewer pins.** A pin stands for a group of sightings, not just one. Sightings go in the same group when they are from the **same trip**, **close together** (within 250 m of the group's first sighting) and **close in time** (at most 20 minutes after the group's last sighting). So when the boat sits still while whales breach, slap and spyhop, you get one pin, not ten. A group never mixes two trips.
- **What a pin looks like.** A round pin with the number of sightings in it, such as **5**. All the pins of one trip share a color, one of **30**, so even a season of 20 or more trips stays easy to tell apart. Trips next to each other in date get clearly different colors. Color is only a hint: tapping a pin names the trip (Q5).
- **Tapping a pin** opens a panel from the bottom of the screen. *Revision 2:* each sighting gets its own line with its time (Q12):
  - **Kai · 9:50 AM** (the trip)
  - Sat, Dec 19 · 4 sightings
  - 10:12:34 AM · Breach
  - 10:14:02 AM · Spyhop
  - 10:20:45 AM · Tail slap
  - 10:31:10 AM · Breach
  - an **Open trip** button, which opens that trip's detail screen. **‹ Back** from there returns to the map.

  *As first built:* one time range and a summary, "10:12 AM – 10:31 AM" and "Breach ×2, Spyhop, Tail slap".
- **A map for one trip.** Trip detail gets a **Show on map** button too, showing only that trip's pins. It's an outlined button under the sightings, so **Done** stays the one big button (Q3).
- **Revision 2: a map button on each trip card.** Each card in the **Trips** list gets its own small **Show on map** button in its bottom-right corner, beside the sighting count. It opens the same one-trip map as trip detail's button, without opening the trip first. Tapping anywhere else on the card still opens the trip. **‹ Back** from the map returns to the list (Q10, Q11).

  > **Kai** ★
  > Sun, Dec 20 · 9:50 AM
  > Capt. Clint · Mate Bree
  > 3 sightings              [ Show on map ]
- **Locations on trip detail, ready for Happywhale.** Each sighting on trip detail shows where it was logged, in small text under the behavior:

  > 10:12:34 AM · **Breach**
  > Lat 20.79123, Long -156.51234

  A sighting logged without a location shows nothing extra, as today. The location can't be changed (D-004, FR-27).
- **Everything Happywhale asks for is then on trip detail:** the date (top of the screen), the boat (title), each sighting's time, the sighting's note (your description), and the location. The tour operator is the same for every trip, so the app doesn't show it.
- **Shared logbook.** On a phone signed in to the logbook (spec 003), the map shows every phone's trips, the same trips the list shows.

### Out of scope
- Changing or adding a location after the fact (D-004, FR-27).
- Sending anything to Happywhale, or exporting a file for it. You copy the details across yourself.
- Photos. Happywhale needs tail photos, but those stay in your phone's camera roll.
- Showing locations in the sighting edit sheet. You said no to that in spec 005 (Q7). Locations go on the trip detail rows instead (Q6).
- Trip notes, the star, sighting notes or locations on the map's pin panel. They're one tap away on **Open trip** (Q12).
- A map on the logging screen or the **Trip ended** panel, the boat's route, or lines joining pins.
- Joining pins from different trips that are in the same spot.
- Maps that work without signal (Q2).
- Filtering the map by boat or month.

## 2. Open questions / assumptions

| # | Question | Proposed assumption if unanswered | Owner answer / decision |
|---|----------|-----------------------------------|--------------|
| 1 | **Where do the map pictures come from?** A map needs pictures of the coast and sea (called "tiles"), downloaded from a map service. It also needs code to pan and zoom them. That would be the app's first outside code (D-002 says no new libraries without a decision). | **Leaflet** (a free, widely used map library, one file plus a style sheet) copied into the app, so there's still no build step. Map pictures from **OpenStreetMap**: free, no account, with a small "© OpenStreetMap" credit in the corner as their rules require. This becomes D-010. *Alternatives (not chosen):* writing our own pan-and-zoom code (more work, and pinch-zoom on iPhone is hard to get right); Google or Apple Maps (need an account and a key). | **Owner, 2026-12-20: yes.** Approved as proposed. |
| 2 | **No signal.** The app works offline (NFR-1), but map pictures have to be downloaded. | The map screen still opens offline, and the pins still show, over a plain background. One line says "The map needs signal. Your pins are still here." Map pictures you've already looked at may still show, because the browser keeps them for a while. *Not chosen:* saving map pictures in advance (OpenStreetMap's rules don't allow bulk downloads). | **Owner, 2026-12-20: yes.** Approved as proposed. |
| 3 | **Which map?** You said "an option in the Review page". | Both: **Show on map** on the **Trips** list and on trip detail (that trip only). They're the same screen. On trip detail it's an outlined button under the sightings and above **Done**, so **Done** stays the one main button (spec 007). The button only shows when at least one sighting has a location, so the map is never empty. *Alternative:* only the map on the **Trips** list, which keeps trip detail as it is. | **Owner, 2026-12-20: yes.** Approved as proposed. |
| 4 | **How close is "together"?** | Same trip, within **250 m** of the group's first sighting, and no more than **20 minutes** after the group's last sighting. The pin sits at the group's first sighting. Both numbers live in one place in the code, so they're easy to change after the real-phone test. | **Owner, 2026-12-20: yes.** Approved as proposed. Later the same day: reasonable for now, but may need adjusting once real trip data comes in. |
| 5 | **Telling trips apart on the map.** | **30 colors**, taken in date order and starting again after the 30th trip. The pin's number is the count of sightings in it. *Agent proposal:* 10 hues around the color wheel, each in a light, a medium and a dark shade, ordered so that trips next to each other in date differ in both hue and shade. The number on a pin is white or near-black, whichever reads better on that color. *Original proposal:* 6 colors, starting again after the 6th trip. *Not chosen:* lines joining a trip's pins in time order. They show the route clearly but make the map busier. | **Owner, 2026-12-20: 30 colors.** "These users will take at least 20 trips and it would be great if it was still distinguishable." The shades and their order are an agent proposal. |
| 6 | **Where do the locations show?** In spec 005 (Q7) you chose not to show coordinates in the sighting edit sheet. | On each trip detail row, in small text under the behavior and note, replacing the 📍 marker. Read-only, with nothing to tap. Not on the logging screen. *Alternative:* a **Copy** button per sighting, for pasting into Happywhale on the phone. It adds a button to every row, so it's left out unless you want it. | **Owner, 2026-12-20: yes.** Approved as proposed. |
| 7 | **How should a location look?** Happywhale works in decimal degrees, the format the phone already saves. | "Lat 20.79123, Long -156.51234": 5 decimal places (about 1 m; phone GPS is good to about 5–10 m), minus for west and south. Labelled Lat and Long so each goes in the right Happywhale box. | **Owner, 2026-12-20: yes.** Approved as proposed. |
| 8 | **Privacy (NFR-6).** Map pictures are downloaded for the area on screen, so OpenStreetMap can tell roughly which part of the sea you're looking at. Your sightings, notes and trips are never sent to them. | Accept this, and say so in NFR-6. It only happens while the map is open. | **Owner, 2026-12-20: yes.** Approved as proposed. |
| 9 | **New since the first draft: Starred only.** The trip list now has a **☆ Starred only** button (spec 007). | The map shows the same trips as the list: with **★ Starred only** on, only starred trips. **Show on map** sits under **Starred only**, outlined like it. *Alternative:* the map always shows the whole year, ignoring the filter. | **Owner, 2026-12-20: yes.** Approved as proposed. |

| 10 | **Revision 2: a map button on each trip card.** You chose "on each trip card". Today the whole card is one big button that opens the trip. | A small outlined **Show on map** button (at least 44 px tall) in the card's bottom-right corner, beside "3 sightings", with space around it so a shaky tap doesn't hit the wrong one. Tapping anywhere else on the card opens the trip, as today. It only shows on trips with at least one location. A mis-tap is easy to undo: **‹ Back** returns to the list. *Alternative:* a shorter **Map** label, which leaves more room on the card but says less. | **Owner, 2026-12-20: approved.** Approved as proposed. |
| 11 | **Revision 2: Back from a card's map** | **‹ Back** (and the phone's Back) returns to the **Trips** list, with the same year and **Starred only** setting. From the map, **Open trip** and then **‹ Back** returns to the map, as on the other maps. | **Owner, 2026-12-20: approved.** Approved as proposed. |
| 12 | **Revision 2: times in the pin panel.** You chose "in the map pin panel". | One line per sighting in the pin, oldest first: the time, written the same way as on trip detail ("10:12:34 AM"), then the behavior. This replaces the time range and the "Breach ×2, Spyhop" summary. The line under the trip becomes the date and count: "Sat, Dec 19 · 4 sightings". Sighting notes and locations stay on trip detail, which keeps the panel short. *Alternative:* times without seconds ("10:12 AM"). | **Owner, 2026-12-20: approved.** Approved as proposed. |
| 13 | **Revision 2: a pin with many sightings** | The panel scrolls, and **Open trip** comes after the last sighting. A long stop could give 15 or more lines. *Alternative:* **Open trip** above the list, so it's always visible without scrolling. | **Owner, 2026-12-20: approved.** Approved as proposed. |

No item in `OPEN_QUESTIONS.md` is touched (there are none open).

## 3. Technical details

### UI / navigation

| Route | Screen |
|---|---|
| `#/review/2026`, `#/review/2026/starred` | Trip list: new **Show on map** button (`.btn btn--secondary`) under the **Starred only** toggle, hidden when the trips shown have no located sightings |
| `#/review/2026`, revision 2 | Each trip card with a located sighting gets a **Show on map** button → `#/trips/<id>/map`, pushed with `FROM_REVIEW` so Back returns to the list (Q10, Q11) |
| `#/review/2026/map`, `#/review/2026/starred/map` | **New** map of the list's trips (Q9). Header: **‹ Back**, title "Map · 2026" |
| `#/trips/<id>` | Trip detail: location line on each row; **Show on map** (`.btn--secondary`) between the sightings and the **Done** / **Continue trip** / **Delete trip** group, hidden when no sighting has a location (Q3) |
| `#/trips/<id>/map` | **New** map of one trip. Header: **‹ Back**, title "Kai · 9:50 AM" |

- New screen `web/js/screens/map.js`: `renderMap(root, ctx, { year, starred })` or `renderMap(root, ctx, { tripId })`. The header uses `screenHeader` from `ui.js`.
- The new routes go in `app.js` before the catch-all for bad `review`/`trips` links, which stays last.
- The map fills the screen under the header. The view fits all pins on open (one pin: zoom about 14). The **+** and **−** zoom buttons are enlarged to at least 44 px, so zooming never needs a pinch (simple-ux rule 16). Pinch and drag still work.
- Pins are Leaflet `divIcon`s (a CSS circle with the count, white text, a dark outline for contrast on blue sea), so no marker images. At least 44 px to tap.
- Tapping a pin opens the existing bottom sheet (`openSheet`, `sheetHeader`) with the trip title, date and time range, the behaviors with counts (`behaviorLabel`, so retired behaviors keep their old names), and **Open trip** → `#/trips/<id>`.
- *Revision 2, pin panel (Q12, Q13):* the date line becomes `formatTripDate` · `sightingCount`; then an `<ol>` (`.pin-sightings`) with one row per sighting: `formatClockSeconds(timestamp)` and `behaviorLabel(behaviorType)`, oldest first, like trip detail's rows but not tappable. The summary line and `behaviorSummary` go. The modal `<dialog>` already scrolls when it's taller than the screen.
- *Revision 2, trip card (Q10):* buttons can't sit inside buttons, so each list item holds the card button and a separate `.trip-card__map` button (`.btn--secondary`, compact, at least 44 px tall), placed over the card's bottom-right corner. The card keeps a right margin on its count row so the two never overlap. Screen readers find two buttons: the trip, and "Show on map, Kai · 9:50 AM". Which cards get one: `hasLocatedSightings` on that trip's events.
- **Back:** **‹ Back** and the phone's Back gesture on the map return to where it was opened. **Open trip** pushes trip detail with a history state, like `FROM_LIST` today, so trip detail's **‹ Back** returns to the map. Trip detail's **Done** still goes Home (spec 007).
- Trip detail rows: the 📍 span becomes a line `Lat 20.79123, Long -156.51234` (`.sighting__where`), smaller and lighter than the note, still readable at 125% text size. The logging screen's 📍 doesn't change.
- Offline note: shown when tiles fail to load (Leaflet's `tileerror`) or `navigator.onLine` is false, and hidden once a tile loads.

### Data model
- **No changes.** Events already have `latitude` and `longitude` (FR-27). No `DB_VERSION` change and no new `Store` methods: the map uses `listTrips()`, `listAllEvents()` and `listEvents(tripId)`, and the existing `tripsForYear` and `starredOnly` helpers.

### New pure helpers (`web/js/trips.js` or a new `web/js/map-groups.js`, unit-tested)
- `distanceMeters(a, b)`: the great-circle (haversine) distance between two `{ latitude, longitude }`.
- `groupSightings(events, { radiusM = 250, gapMs = 20 * 60_000 })`: one trip's visible, located events, oldest first, in groups (Q4). Each group is `{ latitude, longitude, last, events }` (revision 2 dropped `first`, which only the old time range used).
- `mapPins(trips, events)`: pins for the given trips: skips deleted trips and sightings and those without a location; never groups across trips; gives each trip a color index (0–29) in date order (Q5).
- `behaviorSummary(events)`: "Breach ×2, Spyhop, Calf", in the order first seen. *Revision 2: removed, as the pin panel lists each sighting instead.*
- `formatCoords(event)`: "Lat 20.79123, Long -156.51234", or `""` when there's no location (Q7).
- `hasLocatedSightings(events)`: whether to show **Show on map** (Q3).

### Library and config (D-010, Q1)
- Leaflet's current stable release, copied as-is into `web/vendor/leaflet/` (the JS, its CSS and its license file). The version goes in D-010. No npm runtime dependency and no build step.
- It's loaded only when a map screen opens, so the rest of the app doesn't get slower to start.
- New `web/js/config/map.js`: the tile address (`https://tile.openstreetmap.org/{z}/{x}/{y}.png`), the credit text, the 30 trip colors in their order, each with its number color (white or near-black, at least 4.5:1 contrast), and the 250 m / 20 min grouping numbers (Q4).

### Logic & edge cases
- **Offline (NFR-1):** `map.js`, `config/map.js` and the Leaflet files go in `PRECACHE_URLS`, and `CACHE_VERSION` is bumped (`v6` → `v7`). Map tiles come from another site, so the service worker doesn't cache them (it only handles the app's own files). Without signal the pins draw over a plain background (Q2).
- **Data safety (NFR-4):** the map and the location lines only read data. Nothing new is written. Locations stay unchangeable (D-004).
- **Sightings without a location** don't appear on the map. The pin panels don't mention them. Trip detail still lists every sighting.
- **In-progress trips**, this phone's or another phone's (D-008), appear like any other. The map doesn't update while open. It's read once when it opens.
- **A deleted trip** or sighting never shows. An Undo on the trip list puts it back on the map next time it opens.
- **A sighting at the edge of a group:** it's measured from the group's first sighting, not the last, so a slowly drifting boat starts a new pin every 250 m instead of stretching one pin forever.
- **Cloud backup (spec 003):** nothing new to sync. Sightings from another phone show on the map once they've downloaded.
- **iOS Safari:** test pinch-zoom, the enlarged zoom buttons, and that the map doesn't scroll the page behind it. The phone's own text size doesn't change map labels, but pin numbers are set large to start with.

### Implementation notes (found while building)
- **Leaflet 1.9.4**, the current stable release (2.0 is still in beta). It came from the npm package, checked against npm's published checksum. It makes no network calls of its own, and it's copied unchanged. `.editorconfig` tells editors to leave `web/vendor/` alone.
- **A trip's color depends on the map.** Colors go in date order among the trips on that map, so one trip can have a different color on the year map, the **Starred only** map, and its own map (which always uses the first color). Tapping a pin always names the trip.
- **The pin panel's times** read "10:12 AM – 10:31 AM", or just "10:12 AM" when every sighting in the pin is in the same minute. *Revision 2 replaces this with one line per sighting (Q12).*
- **Credit line:** only "© OpenStreetMap" shows. Leaflet's own "Leaflet" link is turned off to keep the map uncluttered; its license is in `web/vendor/leaflet/LICENSE`.
- **Pins are 48 px** with a white ring and a dark edge, so light and dark colors both show on sea and land.
- **Large text:** a location wraps only after its comma ("Lat 20.79000," then "Long -156.51000"), never inside a number.
- **Rare cases:** a map with nothing to show (an old link) says "No sightings with a location." If the map library can't load, the screen says "Couldn't open the map. Please go back and try again."
- **Back:** the history marker that lets trip detail's **‹ Back** return to the list now also covers the map (`FROM_REVIEW`).
- **Tests:** a smoke test now checks that every file under `web/vendor/` is precached. The `web-app-conventions` skill was wrong about the fake clock: a fake date in the past still saves a location. It now says so, and the "no location" test turns location permission off instead. CLAUDE.md and that skill now mention Leaflet.
- **Offline cache:** `config/map.js`, `screens/map.js` and the 3 Leaflet files are precached under one bump, `v6` → `v7`.
- **Revision 2, trip card button:** a `trip-card--with-map` class keeps the count line as tall as the button and leaves room for it, so the two never overlap. Its screen-reader name is "Show on map, Kai · 9:50 AM". A new `locatedTripIds` helper picks the cards that get one, and also decides the list's own **Show on map**.
- **Revision 2, pin panel:** rows reuse trip detail's time and behavior styles. A pin's sightings are already oldest first from the grouping. With 16 sightings on a 600 px tall screen, the panel scrolls and **Open trip** works at the end. In Chrome's screenshots, text from rows scrolled off the top showed just above the panel's rounded edge. A hard clip didn't remove it, so it looks like a screenshot quirk. It's on the phone checklist to confirm.
- **Revision 2, tests:** the e2e helper for the list's **Show on map** now matches the name exactly, since each card's button is named "Show on map, <trip>".
- **Checked against `simple-ux`:** screenshots of the trip list, trip detail, both maps and the pin panel, in light and dark mode, as a Safari tab (390×664) and the Home Screen app (390×800), and at 125% text. Map screenshots used real OpenStreetMap pictures of the test area off Maui. The e2e tests block them.

### Testing approach
- **Unit (`npm test`):** `distanceMeters` against a known distance; `groupSightings` for one spot (1 pin), a spot left and come back to 30 minutes later (2 pins), a slow drift past 250 m (2 pins), a gap of exactly 20 minutes, sightings without a location skipped; `mapPins` never mixes trips, skips deleted ones, colors start again after 30 trips; config: 30 trip colors, no duplicates, each with readable number contrast; `behaviorSummary` with repeats and a retired behavior; `formatCoords` rounding, negative numbers and a missing location.
- **E2E (`npm run test:e2e`):** tile requests are blocked in tests, so nothing goes to OpenStreetMap and the "needs signal" line is tested. The flows:
  - log sightings with a fake GPS position, end the trip (**Done** on the **Trip ended** panel); trip detail shows "Lat …, Long …" on each row;
  - **Show on map** from the trip list: the right number of pins; tap a pin, the panel names the trip; **Open trip** opens it; **‹ Back** returns to the map, and **‹ Back** again to the list;
  - with **★ Starred only** on, the map shows only the starred trip's pins;
  - **Show on map** on trip detail shows only that trip's pins;
  - a year with no located sightings has no **Show on map** button;
  - a sighting with no location shows no location line;
  - *revision 2:* a trip card's **Show on map** opens that trip's map, and **‹ Back** returns to the list; a card for a trip with no location has no map button; tapping the card elsewhere still opens the trip; the pin panel lists each sighting with its time, oldest first.
- **Unit, revision 2:** `behaviorSummary` and its test are removed.
- **Screens:** the map, the pin panel and trip detail in light and dark mode, Safari-tab and Home Screen sizes, and at 125% text (`simple-ux`).
- **Real phone (PR preview), by the owner:** the map with real trips, in sun; *revision 2:* the card's map button is easy to hit without opening the trip by mistake, and the pin panel's times match trip detail; whether 250 m and 20 minutes give a sensible number of pins; whether trips are easy to tell apart by color; the zoom buttons; the "needs signal" line in airplane mode; entering one sighting into Happywhale from trip detail.

## 4. Task list

- [x] Grouping and formatting helpers (`distanceMeters`, `groupSightings`, `mapPins`, `behaviorSummary`, `formatCoords`, `hasLocatedSightings`) + unit tests (FR-37, FR-38)
- [x] Locations on trip detail rows (FR-23, FR-38)
- [x] Copy in Leaflet and its license, `config/map.js`, precache list and cache version bump (D-010, NFR-1)
- [x] Map screen: routes, pins, pin panel, zoom buttons, credit, "needs signal" line (FR-36, FR-37)
- [x] **Show on map** on the trip list (following **Starred only**) and on trip detail (FR-21, FR-24, FR-36, Q3, Q9)
- [x] E2E flows and screenshots (see Testing approach), with tile requests blocked
- [x] Docs: `DECISIONS.md` (D-010: Leaflet, OpenStreetMap, grouping numbers, 30 trip colors, locations on trip detail, which revisits D-004's "no coordinates"); `REQUIREMENTS.md` (overview's "no map view", FR-21, FR-23, FR-24, new FR-36 – FR-38, NFR-1 note on map pictures, NFR-6); `DEV_SETUP.md` (where Leaflet lives and how to update it, e2e list, phone checklist); `OPEN_QUESTIONS.md` (nothing open expected)
- [x] *Revision 2:* **Show on map** on each trip card (FR-22, FR-36, Q10, Q11)
- [x] *Revision 2:* pin panel lists each sighting with its time; `behaviorSummary` removed (FR-37, Q12, Q13)
- [x] *Revision 2:* e2e flows and screenshots (light, dark, both sizes, 125% text)
- [x] *Revision 2:* docs: `REQUIREMENTS.md` (FR-22, FR-36, FR-37), `DECISIONS.md` D-010, `DEV_SETUP.md` (e2e list, phone checklist), the PR description
- [ ] Manual real-phone check on the PR preview (owner)
- [x] Raise PR referencing this spec and its FR IDs

## 5. Approval

- Owner approval: ☑ (2026-12-20, "With that the approach is approved"). All questions approved as proposed except Q5 (30 colors). Q5's shades and order are an agent proposal.
- Owner approval, revision 2: ☑ (2026-12-20, "approved")

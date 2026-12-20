# Spec 007 — Trip notes and a star for the best trips

| | |
|---|---|
| **Status** | Awaiting Approval |
| **Type** | Feature |
| **Branch** | `007-trip-notes-rating-claude` |
| **Requirements touched** | FR-17, FR-18 (a short "Trip ended" step after ending), FR-22 (star and notes on the trip card), FR-23, FR-24 (star and notes on trip detail); new FR-34 (trip notes), FR-35 (star); REQUIREMENTS.md §4 data model |
| **Owner request (verbatim)** | "create a new spec for UX feedback. It would be nice to provide extra metadata about a trip when ending it, or in review. I would like to be able to input optional text to describe the trip and I would like to be able to rate each trip to make it easier to identify trips worth reviewing. Either a 5-point system or maybe a star/no-star." |

## 1. Interpretation

After this ships:

- **Trip notes.** Each trip gets an optional **Trip notes** box for a few words about the whole trip, for example "Calm sea. A mother and calf stayed by the boat for 20 minutes." It is separate from the notes on single sightings.
- **A star for the best trips.** Each trip can be starred: tap **☆ Star this trip**, and it becomes **★ Starred**. Tap again to take the star off. The star is how you find the trips worth looking at again (Q1).
- **When ending a trip.** After the second tap on **End trip** (**Tap again to end**), the trip is ended and saved straight away, as today. Then Home opens with a short **Trip ended** panel on top of it, showing:
  - the trip, such as "Kai · 9:50 AM · 12 sightings";
  - the **☆ Star this trip** button;
  - the **Trip notes (optional)** box;
  - "Changes save automatically. You can change these later in Review.";
  - one big **Done** button.

  Both are optional: tapping **Done** right away (or **‹ Back**) leaves the trip unstarred, with no notes. That's one more tap than today (Q2).
- **In Review.** On trip detail, the star button and the **Trip notes** box sit under **Captain** and **Mate**, and save automatically like the crew. This works for any trip: ended, in progress, or one from before this change.
- **On the trip list.** A starred trip shows **★** next to the boat name, and the first line of its notes shows on the card (Q3). Trips stay in the same order (Q4).

### Out of scope
- A **Starred only** filter or sorting by star on the trip list (Q4). It can come later if the list gets long.
- Notes or a star on the logging screen: its space stays with the behavior grid.
- The **Trip ended** panel when a trip is ended another way: **End & start new** (from **Log a trip**) or **End & continue** (from **Continue trip**). Those trips can be starred and noted in Review (Q5).
- Showing the star or notes on the **Backup** screen, or anything new online beyond saving the two new fields.

## 2. Open questions / assumptions

| # | Question | Proposed assumption if unanswered | Owner answer / decision |
|---|----------|-----------------------------------|--------------|
| 1 | **Star, or 1 to 5?** You suggested either. | **One star: starred or not.** It's one easy choice ("Was this trip worth another look?") and one big button with a label. Five stars ask her to judge each trip on a scale and need five smaller buttons in a row (about 60 px each on an iPhone, still big enough). *Alternative:* **1 to 5 stars**, shown as a row ☆☆☆☆☆ with "Rating (optional)" above it; tapping the chosen star again clears it, and the card shows "★★★★☆". Everything else in this spec stays the same either way. | |
| 2 | **When ending a trip: a panel, or nothing extra?** | **The "Trip ended" panel on Home**, as in §1. It costs one tap (**Done**) at every trip end, but it asks while the trip is fresh in her mind. The trip is already saved before the panel shows, so closing it loses nothing. *Alternative:* no panel. End trip goes straight Home as today, and the star and notes are only in Review. | |
| 3 | **What does the trip card show?** | **★** after the boat name when starred, and the first line of the notes, cut to one line with "…". A trip with no star and no notes looks exactly as today. *Alternative:* the star only, with notes only on trip detail, which keeps the cards shorter. | |
| 4 | **Do starred trips move to the top, or get a filter?** | **No.** Trips stay newest first, and the ★ stands out on the card. A **Starred only** choice can be added in a later spec. | |
| 5 | **Trips ended without the End trip button** (**End & start new**, **End & continue**) | **No panel** for those. She is in the middle of starting or continuing another trip, so a panel would get in the way. They can be starred and noted in Review. | |
| 6 | **How long can trip notes be?** | Up to **1,000 characters** (about a long paragraph), twice the limit of a sighting note. Spaces at the start and end are trimmed, and an empty box counts as no notes. | |
| 7 | **The words on screen** | Panel title **Trip ended**; buttons **☆ Star this trip** / **★ Starred** and **Done**; box **Trip notes (optional)** with the example "e.g. Calm sea, lots of breaches" in light grey. Nothing new on Home itself. | |

No item in `OPEN_QUESTIONS.md` is touched (there are none open).

## 3. Technical details

### UI / navigation

| Where | Change |
|---|---|
| `#/trip/:id` (logging) | **End trip**'s confirm ends the trip, sets a one-time "wrap up this trip" flag, then goes Home as today. |
| `#/` (Home) | If the flag is set, Home renders as usual and opens the **Trip ended** sheet on top. The flag is cleared when read, so a reload of Home doesn't reopen it. |
| `#/trips/:id` (trip detail) | Star button and Trip notes box under the crew fields, sharing the crew section's "Changes save automatically." line. |
| `#/review/:year` (trip list) | Card shows ★ and the notes' first line (Q3). |

- **Shared builder:** a new `web/js/trip-extras.js` builds the star button and notes box for both the sheet and trip detail, as `crew-fields.js` does for the crew. It returns `{ el, values() }` and calls `onChange`.
- **Star button:** a `.btn` (full width, about 56 px tall) with `aria-pressed`. Off: "☆ Star this trip". On: "★ Starred" with a gold tone. The label changes as well as the color (rule 10). If Q1 picks 1 to 5: a `role="group"` row of five buttons labelled "1 star" … "5 stars" for screen readers.
- **Notes box:** a `<textarea>` (`rows` 3, `maxlength` 1000, 16 px or larger so iOS doesn't zoom), through `field()`. Not focused when the sheet opens, so the keyboard doesn't jump up.
- **Trip ended sheet:** `openSheet` + `sheetHeader("Trip ended", …, status)`, the trip line from `tripTitle` + `sightingCount`, the extras, the hint, and a **Done** `.btn--primary` that closes the sheet. Back gesture, **‹ Back** and the backdrop also close it (rule 15). Saving is the same debounced, chained auto-save as the edit sheet, flushed on close and when the app is hidden.
- **Saving code:** the crew section on trip detail and the new sheet both need "debounce, chain, show Saving…/Saved ✓, flush on hide". That logic moves into one small helper in `ui.js` (`autoSaver`), used by the crew section, the extras and the sheet. The event editor keeps its own for now, to keep this change small.
- **Trip card:** `★` in `.trip-card__boat` with `aria-label="Starred"`; the note line in a new `.trip-card__notes` (one line, `text-overflow: ellipsis`).

### Data model
- Trip gains two fields:
  - `starred`: `true` or `false` (Q1). *If Q1 picks 1 to 5:* `rating`, a whole number 1–5 or `null`, instead.
  - `notes`: text or `null`.
- No `DB_VERSION` change: records have no fixed schema. Trips from before have neither field and are read as not starred, no notes.
- `buildTrip` sets `starred: false, notes: null`, so new trips have both fields.
- New pure helper `tripNotes(text)`: trims, caps at 1,000 characters, and turns blank into `null`. New `notesPreview(notes)`: the first line, for the card.
- New `Store.updateTripExtras(id, { starred, notes }, now)`: sets either or both, plus `updatedAt`, in one transaction that also queues the change online (FR-31, NFR-4). The same pattern as `updateTripCrew`.
- **Online (spec 003):** the two fields go up and come back like every other trip field. `encodeValue` already handles booleans and text. The Firestore rules check only who is signed in, not fields, so `firebase/firestore.rules` doesn't change. A phone still on the older app keeps the fields when it edits a trip, because updates copy the whole record.

### Logic & edge cases
- **Crash safety (NFR-4):** ending the trip commits before the sheet opens, as today. Each star tap and notes change commits before "Saved ✓" shows. If the app closes while the sheet is open, the trip is still ended and whatever was saved stays saved.
- **Offline (NFR-1):** all on the phone. `trip-extras.js` goes in `PRECACHE_URLS`, and `CACHE_VERSION` is bumped.
- **Continue trip** keeps the star and notes. Delete and Undo keep them too, since they only touch `deletedAt`.
- **Another phone edits the same trip:** the newer change to the whole trip wins, as for the crew today (spec 003). Two people editing the same trip's notes within seconds is unlikely; the later one is kept.
- **Sighting time and GPS** are untouched (D-004).
- **Tap count** for the main path: **End trip** → **Tap again to end** → **Done** (one more than today). Starring adds one tap, notes need typing.

### Testing approach
- **Unit (`npm test`):**
  - `tripNotes`: trimming, blank to `null`, the 1,000 cap; `notesPreview`: first line only;
  - `buildTrip` includes `starred: false, notes: null`;
  - `Store.updateTripExtras`: sets the star, the notes or both, bumps `updatedAt`, leaves other fields alone, and queues the trip online;
  - a trip without the new fields reads as not starred;
  - Firestore encode/decode round-trips `starred` and `notes`.
- **E2E (`npm run test:e2e`):**
  - end a trip → the **Trip ended** panel shows → tap **☆ Star this trip**, type notes → **Done** → Home; in Review the card shows ★ and the notes' first line;
  - end a trip and tap **Done** at once: the card looks as today;
  - star and notes on trip detail survive a reload; un-starring removes the ★;
  - reloading Home after ending doesn't reopen the panel;
  - **End & start new** shows no panel;
  - existing flows updated for the extra **Done** tap.
- **Screens:** the panel, trip detail and the cards in light and dark mode, Safari-tab and Home Screen sizes, and at 125% text (`simple-ux`).
- **Real phone (PR preview):** end a trip, star it and write a note with the phone keyboard; check the keyboard doesn't hide **Done**, then find the trip in Review.

## 4. Task list

- [ ] `buildTrip` fields, `tripNotes`, `notesPreview`, `Store.updateTripExtras` + unit tests (FR-34, FR-35)
- [ ] Shared `autoSaver` helper in `ui.js`; crew section on trip detail moved onto it (no visible change)
- [ ] `trip-extras.js`: star button and notes box; on trip detail (FR-23, FR-24)
- [ ] **Trip ended** sheet on Home after **End trip** (FR-17, FR-18)
- [ ] ★ and notes line on trip cards (FR-22)
- [ ] Precache list and cache version bump
- [ ] E2E flows and screenshots (see Testing approach)
- [ ] Docs: `DECISIONS.md` (D-009); `REQUIREMENTS.md` (FR-17, FR-22 – FR-24, new FR-34 and FR-35, §4 data model)
- [ ] Manual real-phone check on the PR preview (owner)
- [ ] Raise PR referencing this spec and its FR IDs

## 5. Approval

- Owner approval: ☐

# Spec 007 — Trip notes and a star for the best trips

| | |
|---|---|
| **Status** | In Review (revision 2) |
| **Type** | Feature |
| **Branch** | `007-trip-notes-rating-claude` |
| **Requirements touched** | FR-17, FR-18 (a short "Trip ended" step after ending), FR-21 (**Starred only** filter), FR-22 (star and notes on the trip card), FR-23, FR-24 (star and notes on trip detail; revision 2: a **Done** button); new FR-34 (trip notes), FR-35 (star); REQUIREMENTS.md §4 data model |
| **Owner request (verbatim)** | "create a new spec for UX feedback. It would be nice to provide extra metadata about a trip when ending it, or in review. I would like to be able to input optional text to describe the trip and I would like to be able to rate each trip to make it easier to identify trips worth reviewing. Either a 5-point system or maybe a star/no-star." · 2026-12-20: "I would like to put a starred only filter in the review page. For open questions: 1. One star/or not 2. Trip Ended panel as suggested 3. Star, notes, time, crew, and number of sightings 4. No 5. No panel 6. 1k characters 7. Yes. With those changes I call the scope approved" · 2026-12-20, revision 2: "It looks good but the UX is challenging while editing a trip. The user is encouraged to click Continue Trip. There is a back button in the top left corner that should stay there but I would like to add a button that clearly states the user is done and that it brings you back to the home screen" |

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
- **Done on trip detail** (revision 2). Today the biggest button on trip detail is **Continue trip**, so after editing a trip she is drawn to it, though it reopens the trip for logging. A new big **Done** button, with "Back to Home" in smaller text under it, becomes the main button at the bottom. **Continue trip** stays, as a plain outlined button under it, then **Delete trip**. **‹ Back** stays in the top left corner and still goes back to the trip list (Q9 – Q12).
- **On the trip list.** Each card shows the boat, **★** when starred, the date and time, the crew, the first line of the notes, and the number of sightings (Q3). Trips stay newest first: starred ones don't move to the top (Q4).
- **Starred only.** A **☆ Starred only** button sits under the screen title on the trip list. Tapping it shows only that year's starred trips, and the button turns gold and reads **★ Starred only**. Tapping it again shows all trips. If the year has no starred trips, the screen says "No starred trips in 2026" with a **Show all trips** button (Q8, *Agent proposal*).

### Out of scope
- Moving starred trips to the top of the list (Q4).
- Remembering **Starred only** after leaving Review: it starts off each time Review opens from Home (Q8).
- Notes or a star on the logging screen: its space stays with the behavior grid.
- The **Trip ended** panel when a trip is ended another way: **End & start new** (from **Log a trip**) or **End & continue** (from **Continue trip**). Those trips can be starred and noted in Review (Q5).
- Showing the star or notes on the **Backup** screen, or anything new online beyond saving the two new fields.

## 2. Open questions / assumptions

| # | Question | Proposed assumption if unanswered | Owner answer / decision |
|---|----------|-----------------------------------|--------------|
| 1 | **Star, or 1 to 5?** You suggested either. | **One star: starred or not.** It's one easy choice ("Was this trip worth another look?") and one big button with a label. Five stars ask her to judge each trip on a scale and need five smaller buttons in a row (about 60 px each on an iPhone, still big enough). *Alternative:* **1 to 5 stars**, shown as a row ☆☆☆☆☆ with "Rating (optional)" above it; tapping the chosen star again clears it, and the card shows "★★★★☆". Everything else in this spec stays the same either way. | **Owner, 2026-12-20: one star, or not.** |
| 2 | **When ending a trip: a panel, or nothing extra?** | **The "Trip ended" panel on Home**, as in §1. It costs one tap (**Done**) at every trip end, but it asks while the trip is fresh in her mind. The trip is already saved before the panel shows, so closing it loses nothing. *Alternative:* no panel. End trip goes straight Home as today, and the star and notes are only in Review. | **Owner, 2026-12-20: the Trip ended panel, as suggested.** |
| 3 | **What does the trip card show?** | **★** after the boat name when starred, and the first line of the notes, cut to one line with "…", on top of today's boat, date and time, crew and sighting count. A trip with no star and no notes looks exactly as today. *Not chosen:* the star only. | **Owner, 2026-12-20: star, notes, time, crew and number of sightings.** As proposed. |
| 4 | **Do starred trips move to the top?** | **No.** Trips stay newest first, and the ★ stands out on the card. *Original proposal also left out a filter; the owner asked for one (Q8).* | **Owner, 2026-12-20: no.** Plus a **Starred only** filter, Q8. |
| 5 | **Trips ended without the End trip button** (**End & start new**, **End & continue**) | **No panel** for those. She is in the middle of starting or continuing another trip, so a panel would get in the way. They can be starred and noted in Review. | **Owner, 2026-12-20: no panel.** |
| 6 | **How long can trip notes be?** | Up to **1,000 characters** (about a long paragraph), twice the limit of a sighting note. Spaces at the start and end are trimmed, and an empty box counts as no notes. | **Owner, 2026-12-20: 1,000 characters.** |
| 7 | **The words on screen** | Panel title **Trip ended**; buttons **☆ Star this trip** / **★ Starred** and **Done**; box **Trip notes (optional)** with the example "e.g. Calm sea, lots of breaches" in light grey. Nothing new on Home itself. | **Owner, 2026-12-20: yes.** |
| 9 | **Revision 2: what does the new button say?** | **Done**, with "Back to Home" in smaller text under it, like **Resume trip** on Home shows the trip under its name. It matches **Done** on the Trip ended panel. *Alternative:* **Back to Home** alone. | **Owner, 2026-12-20: approved as proposed.** |
| 10 | **Revision 2: where does it go?** | At the bottom of trip detail, **first** in the button group: **Done**, then **Continue trip**, then **Delete trip**. On a trip with many sightings she scrolls down to reach it, the same as **Continue trip** today. *Alternative:* right under the **Trip notes** box, where she has just been typing, above the sightings. That is closer, but splits the buttons into two places. | **Owner, 2026-12-20: approved as proposed.** |
| 11 | **Revision 2: what happens to Continue trip?** | It stays, but as an outlined button (like **Review** on Home), so **Done** is the one obvious button. On this phone's trip in progress it reads **Resume logging** as today, also outlined. Its behavior doesn't change. | **Owner, 2026-12-20: approved as proposed.** |
| 12 | **Revision 2: Done and the phone's Back gesture** | **Done** goes Home in place of trip detail, so the phone's Back from Home then returns to the trip list, not to the trip. Nothing she typed is lost: changes are saved before Home opens. | **Owner, 2026-12-20: approved as proposed.** |
| 8 | **How does Starred only work?** (owner request, 2026-12-20) | *Agent proposal:* one full-width toggle button under the title of the trip list, the same size and look as **☆ Star this trip**: **☆ Starred only** when off, gold **★ Starred only** when on. It filters the selected year: the year dropdown still works, and changing year keeps the filter on. It is part of the screen's address, so **‹ Back** from a trip returns to the filtered list, but it starts off whenever Review opens from Home. An empty result says "No starred trips in 2026" with a **Show all trips** button. The Undo bar after deleting a trip works the same with the filter on. | **Owner, 2026-12-20: wants a Starred only filter.** Details: agent proposal, shown to the owner with the approved spec. |

No item in `OPEN_QUESTIONS.md` is touched (there are none open).

## 3. Technical details

### UI / navigation

| Where | Change |
|---|---|
| `#/trip/:id` (logging) | **End trip**'s confirm ends the trip, sets a one-time "wrap up this trip" flag, then goes Home as today. |
| `#/` (Home) | If the flag is set, Home renders as usual and opens the **Trip ended** sheet on top. The flag is cleared when read, so a reload of Home doesn't reopen it. |
| `#/trips/:id` (trip detail) | Star button and Trip notes box under the crew fields, sharing the crew section's "Changes save automatically." line. |
| `#/trips/:id`, revision 2 | A **Done** button ("Back to Home" under it), `.btn--primary`, first in `.trip-detail__actions`; it saves anything waiting, then `navigate("/", { replace: true })` (Q12). **Continue trip** / **Resume logging** become `.btn--secondary`. |
| `#/review/:year` (trip list) | Card shows ★ and the notes' first line (Q3). **☆ Starred only** toggle under the header (Q8). |
| `#/review/:year/starred` (new) | The same list, starred trips only. The toggle and the year dropdown both use `replace`, so Back from the list still goes Home. Home and **Log a trip** links still open the unfiltered list. |

- **Shared builder:** a new `web/js/trip-extras.js` builds the star button and notes box for both the sheet and trip detail, as `crew-fields.js` does for the crew. Each change saves through the screen's `autoSaver`: the star at once, the notes after a pause in typing.
- **Star button:** a `.btn` (full width, about 56 px tall) with `aria-pressed`. Off: "☆ Star this trip". On: "★ Starred" with a gold tone. The label changes as well as the color (rule 10). If Q1 picks 1 to 5: a `role="group"` row of five buttons labelled "1 star" … "5 stars" for screen readers.
- **Notes box:** a `<textarea>` (`rows` 3, `maxlength` 1000, 16 px or larger so iOS doesn't zoom), through `field()`. Not focused when the sheet opens, so the keyboard doesn't jump up.
- **Trip ended sheet:** `openSheet` + `sheetHeader("Trip ended", …, status)`, the trip line from `tripTitle` + `sightingCount`, the extras, the hint, and a **Done** `.btn--primary` that closes the sheet. Back gesture, **‹ Back** and the backdrop also close it (rule 15). Saving is the same debounced, chained auto-save as the edit sheet, flushed on close and when the app is hidden.
- **Saving code:** the crew section on trip detail and the new sheet both need "debounce, chain, show Saving…/Saved ✓, flush on hide". That logic moves into one small helper in `ui.js` (`autoSaver`), used by the crew section, the extras and the sheet. The event editor keeps its own for now, to keep this change small.
- **Starred only toggle:** the same `.btn` + `aria-pressed` pattern as the star button, placed between the header and the list. A new pure helper `starredOnly(trips)` filters the year's trips. The empty state reuses `.empty`, with its button navigating to `#/review/:year`.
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

### Implementation notes (found while building)
- **Shared code:** the star button is one `starToggle` in `trip-extras.js`, used for **☆ Star this trip** and for **☆ Starred only**. The Trip ended sheet (`openTripEnded`) lives there too. `autoSaver` in `ui.js` now runs the crew fields as well; the sighting edit sheet keeps its own.
- **Trip detail's section** is now labelled "About this trip" (it was "Crew") for screen readers, since it holds the crew, the star and the notes. One crew e2e test changed for that.
- **Trip detail is longer:** with the star and the notes box under the crew, the sightings list starts below the first screen on an iPhone in a Safari tab, so it needs a scroll. Nothing was removed to make room.
- **An empty year** shows no **Starred only** button, so its only button stays **Log a trip**.
- **The ★ on a card** is a darker gold in light mode, so it is readable on the light card; the gold button keeps dark text in both modes.
- **Revision 2, a failed save:** if a change can't be saved when **Done** is tapped, trip detail stays open and says "Couldn't save your changes. Please try again." rather than leaving. To know, `autoSaver`'s `flush()` now resolves to whether the last save worked.
- **"Saved ✓" waits for everything:** found by CI on the PR. Starring a trip and then typing a note at once could show "Saved ✓" for the star while the note was still waiting. `autoSaver` now shows it only when nothing else is waiting.
- **Offline cache:** `trip-extras.js` is precached, `v5` → `v6`.
- **Checked against `simple-ux`:** screenshots of the panel, the trip list (filter off and on) and trip detail, in light and dark mode, as a Safari tab (390×664) and the Home Screen app (390×800), and at 125% text. Nothing is cut off; every new button is a full-width 56 px button with a text label.

### Testing approach
- **Unit (`npm test`):**
  - `tripNotes`: trimming, blank to `null`, the 1,000 cap; `notesPreview`: first line only;
  - `buildTrip` includes `starred: false, notes: null`;
  - `Store.updateTripExtras`: sets the star, the notes or both, bumps `updatedAt`, leaves other fields alone, and queues the trip online;
  - a trip without the new fields reads as not starred;
  - Firestore encode/decode round-trips `starred` and `notes`;
  - `starredOnly` keeps only starred trips and treats trips without the field as not starred.
- **E2E (`npm run test:e2e`):**
  - end a trip → the **Trip ended** panel shows → tap **☆ Star this trip**, type notes → **Done** → Home; in Review the card shows ★ and the notes' first line;
  - end a trip and tap **Done** at once: the card looks as today;
  - star and notes on trip detail survive a reload; un-starring removes the ★;
  - reloading Home after ending doesn't reopen the panel;
  - **End & start new** shows no panel;
  - **Starred only**: with one starred and one plain trip, only the starred one shows; changing year keeps the filter; Back from that trip's detail returns to the filtered list; a year with none shows "No starred trips in YYYY" and **Show all trips** works;
  - existing flows updated for the extra **Done** tap.
- **Screens:** the panel, trip detail and the cards in light and dark mode, Safari-tab and Home Screen sizes, and at 125% text (`simple-ux`).
- **Real phone (PR preview):** end a trip, star it and write a note with the phone keyboard; check the keyboard doesn't hide **Done**, then find the trip in Review with **Starred only**.

## 4. Task list

- [x] `buildTrip` fields, `tripNotes`, `notesPreview`, `Store.updateTripExtras` + unit tests (FR-34, FR-35)
- [x] Shared `autoSaver` helper in `ui.js`; crew section on trip detail moved onto it (no visible change)
- [x] `trip-extras.js`: star button and notes box; on trip detail (FR-23, FR-24)
- [x] **Trip ended** sheet on Home after **End trip** (FR-17, FR-18)
- [x] ★ and notes line on trip cards (FR-22)
- [x] **Starred only** filter on the trip list, `starredOnly` + unit tests (FR-21, Q8)
- [x] Precache list and cache version bump
- [x] E2E flows and screenshots (see Testing approach)
- [x] Docs: `DECISIONS.md` (D-009); `REQUIREMENTS.md` (FR-17, FR-21 – FR-24, new FR-34 and FR-35, §4 data model); `DEV_SETUP.md` (file table, e2e list, phone checklist)
- [x] *Revision 2:* **Done** button on trip detail; **Continue trip** / **Resume logging** outlined (FR-24, Q9 – Q12) + e2e test
- [x] *Revision 2:* docs: `REQUIREMENTS.md` FR-24, `DECISIONS.md` D-009, `DEV_SETUP.md` e2e list and phone checklist
- [ ] Manual real-phone check on the PR preview (owner)
- [x] Raise PR referencing this spec and its FR IDs

## 5. Approval

- Owner approval: ☑ (2026-12-20, "With those changes I call the scope approved"). Q8's filter details are an agent proposal.
- Owner approval, revision 2: ☑ (2026-12-20, "approved")

# Spec 009 — Bigger text, shorter behavior names, and a pop-up for Other

| | |
|---|---|
| **Status** | In Progress |
| **Type** | Feature |
| **Branch** | `009-bigger-text-other-popup-claude` |
| **Requirements touched** | NFR-3 (bigger text, buttons the same size), FR-10 and FR-11 (two behaviors renamed), FR-12 (still one tap for **Other**: the pop-up comes after the sighting is saved), FR-14 (an **Other** sighting shows its note in the list), FR-15 (a quick note for **Other**), FR-39 (new: the **Other** pop-up); revisits D-006 (behavior names) |
| **Owner request (verbatim)** | "I have a new round of user feedback to create a new spec for: 1. The text needs to be bigger, for everything where it makes sense. The buttons don't need to be bigger but the text should be maximized to fit the button sizes. To accommodate this we can change the behavior text from Peduncle throw to Tail throw, and Fluke-up dive to Fluke 2. When a "Other" behavior is logged a pop-up modal should give the user the option to add text, or quickly select that this behavior annotates when a underwater go-pro was deployed." · 2026-12-20: "If a question is unanswered, assume your assumptions are good: 2. Each option as big as it allows. 3. Keep both 4. Save it as a note 5. Just GoPro is fine 7. Other is fine. After that, the spec is approved" |

## 1. Interpretation

After this ships:

- **Bigger text on every screen.** Buttons, lists, trip cards, sightings and pop-ups get bigger text. Buttons stay the size they are today, so every screen keeps its layout. The text grows to fill them. The table in Q1 lists each kind of text, its size today and its new size.
- **Behavior buttons: each label as big as its button allows** (Q2). On the logging screen, every one of the 12 labels gets its own size, the largest that fits inside its button. Short names get the biggest text: on a typical iPhone, **Calf** and **Fluke** grow from 22 to about 50 pixels, and **Breach** to about 40. **Tail throw**, the longest, goes on two lines at about 30. On a shorter screen, such as an iPhone in a Safari tab, the buttons are shorter, so every label is a bit smaller. The buttons don't move or grow.
- **Two shorter names.** **Peduncle throw** becomes **Tail throw**, and **Fluke-up dive** becomes **Fluke**. They're the same behaviors, so past sightings show the new names too, as when Head lunge became **Chin slap** (Q3). The grid is otherwise unchanged:

  | | Left | Right |
  |---|---|---|
  | Row 1 | 🔴 **Breach** | 🟢 **Spyhop** |
  | Row 2 | **Pec slap** | **Tail slap** |
  | Row 3 | **Chin slap** | **Tail throw** |
  | Row 4 | **Fluke** | 🟠 **Comp pod** |
  | Row 5 | 🟣 **Mother** | 🟣 **Calf** |
  | Row 6 | 🟣 **Escort** | **Other** |

- **A pop-up after Other.** Tapping **Other** saves the sighting straight away, as today: the button flashes, "5 logged" counts it, and its time and GPS location are from the moment of the tap. Then a pop-up slides up from the bottom:

  > **‹ Back**   Other · 10:12:34 AM   Saved ✓
  >
  > [ **GoPro in the water** ]
  >
  > What did you see? (optional)
  > [ text box ]
  > Changes save automatically.
  >
  > [ **Done** ]

  - **GoPro in the water** saves that as the sighting's note and closes the pop-up: 2 taps in all (Q4, Q5).
  - Or she types what she saw. It saves by itself as she types, like every other note. **Done** closes the pop-up.
  - **Done**, **‹ Back**, the phone's Back, or a tap on the dimmed screen above all close it, keeping the sighting as a plain **Other** with whatever was typed. A plain **Other** now takes 2 taps instead of 1 (Q6).
- **An Other sighting shows its note in the list.** On the logging screen, the row reads "Other · GoPro in the water" instead of just "Other ✎", so she can see at a glance that it was saved (Q7). Trip detail already shows every note, so it doesn't change.
- **Changing it later** works as today: tap the sighting to open the edit sheet, where its note can be changed.

### Out of scope
- Bigger buttons, or moving any button.
- Bigger text on the map: the map pictures, the "© OpenStreetMap" credit and the pin numbers stay as they are (Q1).
- The **Other** pop-up anywhere but the logging screen. Changing a sighting to **Other** in the edit sheet doesn't open it, because the edit sheet already has a **Note** box.
- A "GoPro out of the water" button, or any second quick choice (Q5).
- A separate GoPro behavior button, or a GoPro mark that is anything other than the sighting's note (Q4).
- Showing notes in the map's pin panel.
- Other behavior names or colors.

## 2. Open questions / assumptions

| # | Question | Proposed assumption if unanswered | Owner answer / decision |
|---|----------|-----------------------------------|--------------|
| 1 | **How much bigger, and where?** "Everything where it makes sense". | About a fifth bigger everywhere, with buttons kept the same size. In pixels on a typical iPhone (today → new): **behavior buttons** 22 → each as big as fits (Q2); **big buttons** such as **Log a trip**, **Kai**, **Start trip**, **Done**, **Show on map** 20 → 24; **screen titles** such as "Kai · 9:50 AM" 22 → 24; **ordinary text** such as **‹ Back**, trip cards, sighting rows, field labels, the GPS line and "5 logged" 16–18 → 18–20; **small grey text** such as locations, sighting notes, "Changes save automatically." and "Saved ✓" 14–15 → 16–17; **text boxes and dropdowns** 18 → 20. Unchanged: **Whale Watch Log** on Home (already 32), and the map (its pictures, credit and pin numbers). The logging screen's sighting rows are tall enough already, so the same number of sightings fits under the grid. *Alternative:* bigger text only on the logging screen. Behavior buttons: see Q2. | **Owner, 2026-12-20:** Approved as proposed. |
| 2 | **"Maximized to fit": one size for all 12 behavior buttons, or each as big as its own button allows?** | **Each label as big as its own button allows.** *Agent proposal, how:* when the logging screen opens, the app tries sizes for each label and keeps the largest at which it fits inside its button, with today's small margin kept clear at the edges. Words are never split. A two-word label (**Tail throw**, **Pec slap**) may go on two lines when that makes it bigger. It's worked out again when the screen changes size, such as when Safari's toolbar hides. The text never gets smaller than today's (22 px, or 20 and 18 on shorter screens); if a label couldn't fit even at that, it wraps as today. Because each label already fills its button, turning up the phone's text size doesn't change the grid. *Original proposal:* one size for all, set by the longest label (about 27 px). | **Owner, 2026-12-20: each as big as it allows.** The way the sizes are worked out is an agent proposal. |
| 3 | **Past sightings with the old names.** | They show **Tail throw** and **Fluke**, because they're the same behaviors. Nothing saved changes, only the name shown. Note that **Tail slap** sits right above **Tail throw** in the grid. They look alike at a glance, but they're the names you chose, so they stay. | **Owner, 2026-12-20: keep both.** Approved as proposed. |
| 4 | **What does "GoPro in the water" save?** | It becomes the sighting's **note**: "GoPro in the water". It then shows on trip detail like any note (under the time, ready for matching with the video later), is copied online with the trip, and can be changed in the edit sheet. Nothing new is stored, so old trips and other phones need no update. If she already typed something, the GoPro words go first: "GoPro in the water. Two whales near the boat". *Alternatives:* a separate GoPro mark on the sighting (needs a change to how sightings are saved, and to the backup); a 13th behavior button. | **Owner, 2026-12-20: save it as a note.** Approved as proposed. |
| 5 | **The button's words.** You wrote "an underwater go-pro was deployed". | **GoPro in the water**: plain words she would say, and short enough to fit the big button. One quick choice only, so the pop-up has one question and at most two choices (simple-ux rule 17). *Alternatives:* "Underwater GoPro deployed"; a second button "GoPro out of the water" (a second quick choice, which makes the pop-up busier). | **Owner, 2026-12-20: just GoPro is fine.** Approved as proposed. |
| 6 | **Does the pop-up get in the way?** While it's open, the behavior buttons are covered. | Accept it: one tap closes it (**Done**, or a tap on the dimmed screen above). A tap on the dimmed screen only closes the pop-up and never logs the button under it. The keyboard doesn't open by itself, so the **GoPro in the water** button is right there and nothing jumps around; she taps the text box to type. *Alternatives:* open the keyboard at once (quicker to type, but covers half the screen); a small "Add a note" link on the screen instead of a pop-up. | **Owner, 2026-12-20:** Approved as proposed. |
| 7 | **Showing the note on the logging screen.** Today a noted sighting shows only a small ✎. | For **Other** only, the row shows its note after the name, on one line, cut with "…" if long: "Other · GoPro in the water". The other behaviors keep the ✎, since their name already says what they are. *Alternative:* no change (just the ✎). | **Owner, 2026-12-20: Other is fine.** Approved as proposed. |

No item in `OPEN_QUESTIONS.md` is touched (there are none open).

## 3. Technical details

### UI / navigation
- No new routes or screens. The pop-up is a bottom sheet (`openSheet`, `sheetHeader`) over `#/trip/<tripId>`, like the sighting edit sheet.
- `web/js/event-editor.js` gets `openOtherSheet({ store, event, onChange })`, next to `openEventEditor`. It saves with `autoSaver` from `ui.js` (as trip detail and the Trip ended panel do), so there's no Save button and typing is saved when the app is hidden. Content, in order: **GoPro in the water** (`.btn btn--primary`), the note box (`field`, label "What did you see? (optional)", `maxlength` 500 like the edit sheet's), "Changes save automatically.", **Done** (`.btn btn--secondary`). No `autofocus` (Q6).
- `web/js/screens/logging.js`: `logBehavior` opens the sheet after `store.addEvent` succeeds, only for `key === "other"`. If the save fails, the usual error shows and no pop-up opens. `eventRow` shows "Other · <note>" (`.event__note`, one line with an ellipsis) for an **Other** with a note (Q7).
- `web/js/config/behaviors.js`: the two labels change (keys `peduncle_throw` and `fluke_up_dive` stay, as the file's header requires). The quick note's words live here too, as `GOPRO_NOTE = "GoPro in the water"`, so they're easy to change.

### Text sizes (`web/css/styles.css`)
- Sizes are set per element today. They move to a few named sizes at the top of the file (`--text-small`, `--text-body`, `--text-button`, `--text-title`), so the whole app can be tuned in one place after the phone test.
- **Heights don't change.** `min-height` values stay as they are; where bigger text would make a button taller, its padding shrinks instead. The root font size isn't changed, because that would grow every button and gap along with the text.
- **Behavior buttons (Q2, agent proposal):** each label is sized on its own, in JavaScript, since CSS can't fit text to a box.
  - The label goes in a `<span class="behavior__label">`. A new `fitBehaviorLabels(grid)` in `logging.js` sets each span's `font-size` to the largest whole pixel size at which it fits the button's inner box (`clientWidth`/`clientHeight` less padding): no overflow sideways or down, and no word wider than the box (so words never split). It tries the label on one line and, for a label with a space, wrapped; the larger fit wins.
  - The search is a pure, unit-tested helper in `trips.js`, `largestFit(fits, { min, max })`: a binary search over whole pixels, given a `fits(size)` test. `min` is the label's CSS size, which stays as today (22 px, or 20 and 18 on the two shorter steps) and is both the starting size and the floor; `max` is the box's height.
  - It runs once the grid is on screen, and again from a `ResizeObserver` on the grid (screen height changes the buttons, which use `10dvh`). It's disconnected in the screen's cleanup. 12 labels × about 6 tries is a few milliseconds and never delays a tap.
  - `line-height` drops to about 1.05 for two-line labels so they use the height well. The flash on tap (`.is-flash`) is unaffected, because it only changes colors.
  - If measuring finds no room (for example, the button isn't laid out yet), the label keeps the CSS size.
  - The side padding can shrink a little to give the labels more room. The 3 screen-height steps the grid already has (tall, `max-height: 700px`, `max-height: 600px`) keep setting button heights and the floor sizes.
- Long labels on big buttons, such as "Tap again to delete trip", are checked for wrapping at 375 px. A label that wraps makes its button taller, so the size is chosen to keep them on one line.
- Unchanged: `.home__title`, `.map-pin__dot`, `.leaflet-control-attribution`, the map's zoom buttons.

### Data model
- **No changes.** The GoPro words go in the existing `note` field (Q4). No `DB_VERSION` change and no new `Store` methods: the sheet uses `store.updateEvent(id, { note })`.

### New pure helper (`web/js/trips.js`, unit-tested)
- `withGoProNote(note)`: "GoPro in the water" when the note is empty; "GoPro in the water. <note>" otherwise; unchanged when the note already starts with it (a second tap doesn't repeat it). Trims, and keeps the result within 500 characters.

### Logic & edge cases
- **One tap (FR-12, NFR-2):** the sighting is created and committed before the pop-up opens, exactly as today. The pop-up never delays or blocks the save, and its time and GPS location are never changed (FR-27).
- **Data safety (NFR-4):** each note change is a normal `updateEvent`, committed before "Saved ✓" shows. Typing is saved after a short pause, on **Done**, on close, and when the app is hidden. If the app is closed mid-typing, the sighting is safe, and so is the note up to the last pause.
- **Offline (NFR-1):** no new files, so `PRECACHE_URLS` and `CACHE_VERSION` don't change. The changed files are already precached.
- **Cloud backup (spec 003):** notes already go online; nothing new to sync. Renamed behaviors show the new names on every phone once updated, because only the key is saved.
- **Leaving the screen** with the pop-up open (the phone's Back closes the pop-up first; **‹ Home** isn't reachable under it): `closeSheets()` on cleanup already closes it, and the note is flushed.
- **Phone text size (NFR-3, simple-ux rule 9):** the behavior labels already fill their buttons, so a larger phone text size doesn't change them. Everything else grows with it, as today.
- **Rapid taps:** a second tap on **Other** can't happen while the pop-up is open, since it covers the grid. The edit sheet and the pop-up are never open together.
- **A failed note save** shows "Couldn't save" in the pop-up's header, as the edit sheet does.
- **iOS Safari:** check the keyboard doesn't hide **Done** while typing (the sheet scrolls; the keyboard's own **done** also closes the keyboard), and that a tap on the dimmed area closes the pop-up without logging the button under it.

### Implementation notes (found while building)
- **Sizes chosen** (`--text-*` at the top of `styles.css`): small grey text 17 px, ordinary text 18, text boxes, dropdowns and list rows 20, big buttons and screen titles 24. A few small labels went up less to keep room: the "In progress" badge 14 → 16, "Saved ✓" 14 → 16, and the title in a pop-up's header stays at 18, beside **‹ Back** and "Saved ✓".
- **The logging screen's title** keeps its old size (22 px, 20 on shorter screens). Its header holds **‹ Home**, the trip and **End trip** on one line, and a bigger title wrapped.
- **Button heights:** measured before and after on every screen at 390×664, 390×800 and 375×548. No button changed height. Button padding shrank to make room. **Done / Back to Home** on trip detail is 5 px shorter, since its padding shrank too. Text boxes are 4 px taller, trip cards 5 px. A sighting's location on trip detail now goes on two lines, "Lat 20.79000," then "Long -156.51000", which makes each row taller.
- **Behavior label sizes** on an iPhone 13 (390 wide): Safari tab (60 px buttons): **Tail throw** 34 px on one line, **Comp pod** 32, **Fluke**, **Calf**, **Escort** and **Other** 42. Home Screen app (80 px buttons): **Fluke** and **Calf** 61, **Other** 59, **Tail throw** 34. iPhone SE in a tab (52 px buttons): 30–34. With today's button heights, one line was always bigger than two, except for **Pec slap** at 125% text. The buttons' side padding went from 8 to 12 px so the biggest labels don't touch the edges.
- **Exact sizes:** whole-pixel measuring let a label be 0.1 px too tall, which grew its row by 0.1 px. The fit uses exact sizes (`getBoundingClientRect`), and the e2e test checks each button keeps its CSS height.
- **At 125% text**, the behavior labels fill their buttons as at 100%. Elsewhere, the logging header was already cramped before this spec: the title wraps to "Kai · 9:50 / AM", and an armed **Tap again to end** goes on two lines. Not changed here.
- **An Other note is cut short on the logging screen** at 390 px: "Other · GoPro in the …", because the 📍 and the time share the line. As approved (Q7: one line). Raised with the owner.
- **Double tap on Other** logs two sightings, as before, but opens only one pop-up.
- **The renamed labels on old sightings** are covered by the config unit test (`behaviorLabel("peduncle_throw")` is "Tail throw"), not by an e2e test: the key is unchanged, so new and old sightings are the same to the app.
- **GoPro words** live in `config/behaviors.js` (`GOPRO_NOTE`), and the 500-character note limit is now one constant (`EVENT_NOTE_MAX`), shared with the edit sheet.

### Testing approach
- **Unit (`npm test`):** `withGoProNote` with an empty note, a typed note, a note that already starts with the GoPro words, and a long note; `largestFit` finds the edge exactly, returns `min` when nothing fits and `max` when everything does; config test: the two new labels, and keys unchanged.
- **E2E (`npm run test:e2e`):**
  - tap **Other**: "1 logged" shows, then the pop-up; **GoPro in the water** closes it; the row reads "Other · GoPro in the water"; trip detail shows the note;
  - type a note in the pop-up, tap **Done**: the row shows it, and it's still there after a reload;
  - **‹ Back** and a tap on the dimmed area close the pop-up without a note, leaving one **Other** sighting and no other;
  - tapping any other behavior opens no pop-up;
  - the grid shows **Tail throw** and **Fluke**, and an old **Peduncle throw** sighting shows as **Tail throw** on trip detail;
  - every behavior label fits inside its button (no overflow), **Fluke** is bigger than **Tail throw**, no label is smaller than today's size, and the buttons are the same height as before; after the window is resized shorter, the labels are refitted;
  - existing flows that tap **Other** close the pop-up first.
- **Screens (`simple-ux`):** every screen (Home, setup, crew, logging, the pop-up, the edit sheet, Review, trip detail, the Trip ended panel, Backup, the map's pin panel), light and dark, Safari tab (390×664) and Home Screen app (390×800), at 125% text, plus 375 px wide (iPhone SE/mini) and the shortest step (`max-height: 600px`) for the grid. Check that nothing is cut off and no button grew.
- **Real phone (PR preview), by the owner:** the text is easier to read in sun; every behavior label fits and the mixed sizes are easy to read; **GoPro in the water** is quick to hit; the pop-up is easy to close when a whale breaches straight after.

## 4. Task list

- [x] Rename **Tail throw** and **Fluke**, plus the config test (FR-10, FR-11, Q3)
- [x] Named text sizes and bigger text on every screen, buttons the same size (NFR-3, Q1)
- [x] `largestFit` + unit tests, and each behavior label sized to its button (NFR-3, Q2)
- [x] `withGoProNote` + unit tests (Q4)
- [x] The **Other** pop-up, and the note on **Other** rows in the logging list (FR-12, FR-14, FR-15, FR-39, Q5 – Q7)
- [x] E2E flows and screenshots (see Testing approach)
- [x] Docs: `DECISIONS.md` (D-011: text sizes, each behavior label sized to its button, the new names, the **Other** pop-up and its GoPro note; revisits D-006's names); `REQUIREMENTS.md` (FR-11's note on names, FR-14, new FR-39, NFR-3); `DEV_SETUP.md` (e2e list, phone checklist); `OPEN_QUESTIONS.md` (nothing open expected)
- [ ] Manual real-phone check on the PR preview (owner)
- [ ] Raise PR referencing this spec and its FR IDs

## 5. Approval

- Owner approval: ☑ (2026-12-20, "After that, the spec is approved"). Q1 and Q6 approved as proposed. Q2: each label as big as its button allows; how the sizes are worked out is an agent proposal. Q3, Q4, Q5 and Q7 approved as proposed.

# Spec 006 — Real time slots, captain and mate, and a better behavior grid

| | |
|---|---|
| **Status** | Done (merged in PR #4) |
| **Type** | Feature |
| **Branch** | `006-times-captain-behaviors-claude` |
| **Requirements touched** | FR-4, FR-5 (real time slots), FR-6, FR-9 (crew step), FR-10, FR-11 (labels, order, colors), FR-22, FR-23 (crew shown in Review), FR-29 (new: captain and mate), NFR-3 (bigger logging screen); resolves OQ-1 and OQ-2 |
| **Owner request (verbatim)** | "I need to open a new branch to made some edits based on user feedback below: 1. The Kai times should be 7:30a, 9:50a, 12:20p, 2:40p, 5:00p 2. The Aloha times should be 7:00a, 9:20a, 11:50a, 2:10p, 4:00p 3. After picking the time for a trip there should be an optional text box to log the captain's name 4. It would be gret if the log behaviors page had larger fonts and buttons if possible 5. The top 2 buttons should be breach and spyhop. Mother, calf and escort should be close in order 6. Change the following behavior names: competition pod to comp pod, head lunge to chin slap, Logging (resting) to calf, mother and calf to mother, and blow to escort 7. Let's change the colors of the buttons: Breach should be red, spyhop should be green, comp pod should be orange, mother, calf, and escort should be the same but distinct color and the other can remain the same." · follow-up: "I also want to have a dropdown for captain and mate names when starting a trip. The possible captains should be Clint, Darryl, Jack, Mark, Zach, and Other. The possible mates should be Bree, Jess, JJ, Meredith, Nicole, Sy, Val, and Other." |

## 1. Interpretation

Changes from user feedback. After this ships:

- **Real departure times.** **Kai** offers 7:30 AM, 9:50 AM, 12:20 PM, 2:40 PM and 5:00 PM. **Aloha** offers 7:00 AM, 9:20 AM, 11:50 AM, 2:10 PM and 4:00 PM. The placeholder times go away.
- **Captain and mate.** After you tap a time, say "Kai · 9:50 AM", a short screen asks **Captain** and **Mate**, each a dropdown, and then you tap **Start trip**:
  - **Captain:** Clint, Darryl, Jack, Mark, Zach, Other.
  - **Mate:** Bree, Jess, JJ, Meredith, Nicole, Sy, Val, Other.
  - Both are optional. Picking **Other** shows a text box for typing the name.
  - For an **Other** boat, the same two dropdowns sit in the existing form, under **Start time**.
  - The crew shows on the trip's card and on trip detail in **Review**. It can be changed later on trip detail.
  - This replaces item 3's plain captain text box: the dropdown's **Other** choice covers names not on the list.
- **A bigger logging screen.** Larger buttons and larger text, so sightings are easier to tap and read on a boat.
- **New behavior names, order and colors.** The 12 buttons become (left column, right column):

  | | Left | Right |
  |---|---|---|
  | Row 1 | 🔴 **Breach** | 🟢 **Spyhop** |
  | Row 2 | **Pec slap** | **Tail slap** |
  | Row 3 | **Chin slap** | **Peduncle throw** |
  | Row 4 | **Fluke-up dive** | 🟠 **Comp pod** |
  | Row 5 | 🟣 **Mother** | 🟣 **Calf** |
  | Row 6 | 🟣 **Escort** | **Other** |

  - **Breach** is red, **Spyhop** green and **Comp pod** orange.
  - **Mother**, **Calf** and **Escort** share one purple.
  - The other buttons keep today's dark blue.

### Out of scope
- Adding or removing crew names inside the app. The lists live in one config file, the same way the boats and behaviors do (D-003).
- Crew on the logging screen. Its space goes to the bigger buttons (Q7).
- More than one mate per trip (Q4).
- Other changes to trip setup, the edit sheet or Review.

## 2. Open questions / assumptions

| # | Question | Proposed assumption if unanswered | Owner answer / decision |
|---|----------|-----------------------------------|--------------|
| 1 | **OQ-2: Aloha's last trip at 4:00 PM.** The other Aloha trips (and all of Kai's) are 2 hours 20–30 minutes apart, so about 4:30 PM would fit the pattern. Is 4:00 PM right? | **4:00 PM**, exactly as written. | **Owner, 2026-12-19: 4:00 PM is right.** |
| 2 | **Where are captain and mate asked?** You said "after picking the time". | Tapping a time opens a short screen titled "Kai · 9:50 AM", with **Captain**, **Mate** and a **Start trip** button. That's one more tap than today. *Alternative (not chosen):* put the dropdowns above the times, with no extra tap. | **Owner, 2026-12-19: select the crew after the time.** The crew step screen, as proposed. |
| 3 | **Choosing "Other" in a dropdown** | A **Name** text box appears under that dropdown. A blank box counts as no name. Typed names are not remembered for next time. | **Owner, 2026-12-19: yes.** |
| 4 | **How many mates per trip?** | **One** captain and **one** mate. | **Owner, 2026-12-19: one mate per trip.** |
| 5 | **The same crew lists for every boat?** | Yes. Kai, Aloha and Other boats all use the same two lists. Each dropdown starts on **Not set**, and nothing is remembered from the last trip. | **Owner, 2026-12-19: all boats use the same crew lists.** |
| 6 | **Change the crew after the trip starts?** | Yes, on trip detail in **Review**: the same two dropdowns under the title, saved automatically like notes. Not on the logging screen (Q7). | **Owner, 2026-12-19: yes.** |
| 7 | **Where does the crew show?** | On the trip card and on trip detail: "Capt. Clint · Mate Bree" (only the parts that are set). The logging screen header stays "Kai · 9:50 AM". | **Owner, 2026-12-19: yes.** |
| 8 | **Past sightings of renamed behaviors.** Some renames look like a new name for the same behavior. Others look like a different behavior. | **Same behavior, new name:** Competition pod → **Comp pod**, Head lunge → **Chin slap**. Past sightings show the new name too. **Different behavior:** Blow → **Escort**, Logging (resting) → **Calf**, Mother & calf → **Mother**. These become new buttons. Past sightings keep their old name, such as "Blow", so old trips stay true. Old names can still be kept when editing an old sighting, but can't be picked for a new one. | **Owner, 2026-12-19: yes.** |
| 9 | **OQ-1: the button order** | The grid in §1. Breach and Spyhop are on top. Mother, Calf and Escort sit together near the bottom, and **Other** stays last. *Alternative (not chosen):* move Mother, Calf and Escort higher. This list becomes the real one, which closes OQ-1. | **Owner, 2026-12-19: the grid is good.** This closes OQ-1. |
| 10 | **Exact colors** | Bold red, green, orange and purple, picked to read well in sunlight in both light and dark phone settings. Orange may use dark text instead of white so the label stays readable. Colors are an extra cue: the labels don't change (NFR-3). | **Owner, 2026-12-19: yes.** |
| 11 | **How much bigger?** | Button labels about 25% larger (18 → 22 px), buttons about 20% taller, and bigger text in the sightings list and on **End trip**. The trade-off: fewer recent sightings fit under the grid, about 3–4 rows on a typical iPhone. Small phones like the iPhone SE get a smaller increase, so 2 rows still fit. Your phone's text-size setting is still respected where possible. | **Owner, 2026-12-19: yes.** |

## 3. Technical details

### UI / navigation

| Route | Screen |
|---|---|
| `#/setup/kai` | Time slots for Kai (unchanged; tapping a slot now goes to the crew step) |
| `#/setup/kai/09:50` | **New crew step**: title "Kai · 9:50 AM", Captain and Mate dropdowns, **Start trip**. A time that isn't one of the boat's slots redirects to `#/setup/kai`. |
| `#/setup/other` | Other boat form, now with Captain and Mate under Start time |

- **Crew fields:** one shared builder in a new `web/js/crew-fields.js`, used by setup and trip detail. Each field is a `<select>` with **Not set**, the names, and **Other…**. Choosing **Other…** reveals a text input (`maxlength` 40, `autocapitalize="words"`). Font size ≥ 16 px stops iOS zooming in.
- **Start trip** stays guarded against double taps, as the slot buttons are today.
- **Trip detail:** the crew fields sit under the meta line and save on change (debounced on typing), showing "Saved" like the edit sheet.
- **Trip card:** a "Capt. Clint · Mate Bree" line when either is set.

### Config
- `web/js/config/boats.js`: Kai `["07:30", "09:50", "12:20", "14:40", "17:00"]`, Aloha `["07:00", "09:20", "11:50", "14:10", "16:00"]`. The placeholder note is removed.
- New `web/js/config/crew.js`: `CAPTAINS = ["Clint", "Darryl", "Jack", "Mark", "Zach"]` and `MATES = ["Bree", "Jess", "JJ", "Meredith", "Nicole", "Sy", "Val"]`. **Other…** is added by the UI, not listed.
- `web/js/config/behaviors.js`: the new list in grid order, each entry with a `tone` (`red`, `green`, `orange`, `crew` or none), so colors stay in the one config file (FR-11). Keys:
  - renamed, same key: `competition_pod` ("Comp pod"), `head_lunge` ("Chin slap");
  - new keys: `mother`, `calf`, `escort`;
  - retired: `blow`, `logging`, `mother_calf` move to a `RETIRED_BEHAVIORS` list with their old labels (Q8).
  - `behaviorLabel()` also checks the retired list, so old sightings show "Blow", not `blow`. The edit sheet's existing "keep an old key selectable" option shows that label too.

### Data model
- Trip gains `captain` and `mate`: the name as text, or `null`. Storing the name rather than a list index keeps old trips correct if the lists change later.
- No `DB_VERSION` change: IndexedDB records have no fixed schema. Older trips have no such fields, and the code reads a missing field as `null`.
- `buildTrip({ ..., captain, mate })` trims both names, and a blank name becomes `null`.
- New `Store.updateTripCrew(id, { captain, mate }, now)` sets both fields and `updatedAt` in one transaction (sync-ready, spec 003).
- New pure helper `crewLine(trip)` returns "Capt. Clint · Mate Bree", one part, or "".

### Styles
- `.behavior`: larger font size and min-height (Q11), with a smaller bump inside the existing `max-height: 700px` rule. The event list, the **End trip** button and the header title get matching increases.
- Tone classes `.behavior--red`, `--green`, `--orange` and `--crew`, with light and dark variants. Text-on-color contrast stays at least 4.5:1, or 3:1 for the large bold labels. The tap flash still works on every tone.

### Logic & edge cases
- **Offline (NFR-1):** new files (`crew.js`, `crew-fields.js`) go in `PRECACHE_URLS`, and `CACHE_VERSION` is bumped.
- **Crash safety (NFR-4):** the crew is saved in the same write that creates the trip. Crew edits on trip detail are committed before "Saved" shows.
- **Existing trips** keep their start times. Only the choices offered for new trips change.
- **One trip in progress** (D-003): the existing "End & start new / Resume instead" sheet still shows first, before the boat picker. The crew step doesn't change that.
- **Sighting time and GPS** are untouched (D-004).

### Implementation notes (found while building)
- **Phone sizes:** Playwright's iPhone 13 is 390×664, the space left in a Safari tab, so the existing "short screen" sizes apply to most iPhones in a tab. Three size tiers now:
  - the Home Screen app: biggest, about 4 rows of sightings under the grid;
  - most iPhones in a Safari tab: bigger than before, about 3 rows;
  - an iPhone SE in a Safari tab (under 600 px tall): text a little larger than before, buttons the same height. Only about 1 row of sightings fits there (it was about 1½ before). From the Home Screen an SE fits about 3.
- **The location note** ("📍 Your location is saved…") moved from the time list to the crew step, because the trip (and the permission prompt) now starts there.
- **The phone's Back gesture** from the logging screen now returns to the time list ("Kai: start time") instead of the boat list, because the time list stays in the history. The crew step itself is replaced by the trip.
- **The crew lists' first choice** is **Not set**. A name that isn't in the lists, from **Other…**, shows on trip detail as **Other…** with the name in its box.
- **Edit sheet:** a sighting with a retired behavior shows its old name, such as "Blow", in the **Behavior** dropdown. Before, it showed the stored key.
- **Offline cache:** `crew.js` and `crew-fields.js` are precached under one bump, `v3` → `v4`.
- **UX skill:** the owner asked mid-way for a `simple-ux` skill (main user: an elderly woman who finds complicated tech hard). It was added on this branch as its own commit, and this spec's screens were checked against it, in light and dark mode and at 125% text size.

### Testing approach
- **Unit (`npm test`):**
  - config: 5 slots per boat, the exact times; crew lists not empty and without duplicates; 12 behaviors with unique keys; retired keys don't clash with live ones; tones are valid;
  - `behaviorLabel("blow")` returns "Blow", and `behaviorLabel("head_lunge")` returns "Chin slap";
  - `buildTrip` with crew (trimmed, blank becomes `null`);
  - `crewLine` for none, one or both set;
  - `updateTripCrew` saves the crew and bumps `updatedAt`, leaving everything else alone.
- **E2E (`npm run test:e2e`):**
  - tap Kai and **9:50 AM**, pick Captain Clint and Mate **Other** with "Sam" typed, start, log a sighting, end the trip; the card shows "Capt. Clint · Mate Sam";
  - start a trip with no crew; the card shows no crew line;
  - Other boat with a captain;
  - change the crew on trip detail; it survives a reload;
  - the grid's first two buttons are Breach and Spyhop;
  - existing flows updated for the new labels and times.
- **Real phone (PR preview):** check the sizes and colors in daylight, the crew step, and that 3–4 sightings still show under the grid.

## 4. Task list

- [x] Real Kai and Aloha time slots (FR-4, FR-5) + config tests
- [x] Behaviors: new names, order and tones; retired keys keep their labels (FR-10, FR-11) + unit tests
- [x] Behavior colors and bigger logging screen (NFR-3)
- [x] Crew config, `buildTrip` crew fields, `crewLine`, `Store.updateTripCrew` + unit tests
- [x] Crew step after picking a time, and crew fields on the Other boat form (FR-6, FR-9, FR-29)
- [x] Crew on trip cards and trip detail, editable on detail (FR-22, FR-23, FR-29)
- [x] Precache list and cache version bump
- [x] E2E flows (see Testing approach)
- [x] Docs: `DECISIONS.md` (D-006); remove OQ-1 and OQ-2 from `OPEN_QUESTIONS.md`; `REQUIREMENTS.md` (FR-4 – FR-6, FR-9, FR-10, FR-22, FR-23, new FR-29, §4 data model)
- [x] Manual real-phone check on the PR preview (owner)
- [x] Raise PR referencing this spec and its FR IDs

## 5. Approval

- Owner approval: ☑ (2026-12-19)

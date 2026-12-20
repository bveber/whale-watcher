---
name: web-app-conventions
description: How Whale Watch Log's code is built and tested. A framework-free PWA (plain ES modules, hash router, IndexedDB Store, bottom sheets), offline caching, phone-first UI rules and the test setup, including known Playwright pitfalls. Load before writing or reviewing any code under web/, tests/ or e2e/.
---

# Whale Watch Log: code conventions

The app is a static PWA in `web/`, with **no framework and no build step** (D-002). `npm install` brings in test tools only. The one runtime library, Leaflet for the map, is copied unchanged into `web/vendor/leaflet/` and loaded only by the map screen (D-010). Never edit those files; DEV_SETUP §2 says how to update them.

## Architecture
| Piece | Where | Use it like this |
|---|---|---|
| DOM | `dom.js` → `h(tag, props, ...children)` | All UI is built with `h`. Text always goes through text nodes, never `innerHTML`, so user notes can't inject markup. |
| Routing | `router.js` | Hash routes (`#/trips/:id`), listed in `app.js`. A screen is `render(root, ctx, ...params)`; it may return a cleanup function. `navigate(path, { replace, state })`. |
| Storage | `db.js` → `Store` | IndexedDB. Each write is one transaction that resolves only once it has **committed** (NFR-4). Records carry UUIDs, `updatedAt` and `deletedAt`. Each write also queues its records in the `outbox` for cloud backup. |
| Pure logic | `trips.js` | Building records, sorting, counting, formatting. No DOM or storage, so it can be unit-tested. |
| Shared UI | `ui.js` | `screenHeader`, `openSheet` (a bottom-sheet `<dialog>`; it pushes a history entry so phone Back closes it), `choiceSheet`, `twoTapConfirm`, `flash`. |
| Sighting editor | `event-editor.js` | One shared edit sheet. It saves automatically and has no Save button. It changes the behavior and the note only. |
| Config | `config/behaviors.js`, `config/boats.js`, `config/crew.js` | Never change a behavior `key` after trips exist; change its `label` instead, or move it to `RETIRED_BEHAVIORS` so old sightings keep its name. |
| Cloud backup | `cloud/sync.js`, `cloud/firestore.js`, `cloud/auth.js` | Plain `fetch` to Firebase (spec 003). Never awaited by a screen that logs or edits. Tests use `tests/helpers/fake-firebase.mjs`. |
| Offline | `sw.js` | Every file under `web/` must be in `PRECACHE_URLS`. Bump `CACHE_VERSION` whenever that list changes. |

Screens live in `web/js/screens/`: home, setup, logging, review, map and backup. A screen's cleanup must undo what it started: GPS, wake lock, open sheets (`closeSheets()`) and armed two-tap buttons.

## Data rules
- **Soft deletes only.** Set `deletedAt` and `updatedAt`, and filter deleted records out of every list.
- **One trip in progress per phone** (D-008). `startTrip` and `continueTrip` stamp `store.phoneId` and end this phone's other trip in the same transaction. Other phones' trips (`onThisPhone` is false) are never ended.
- A sighting's `timestamp`, `latitude` and `longitude` are set once, at the tap, and never edited (OQ-8, D-004).
- Store behavior **keys**, not labels.

## UI rules (outdoor, one-handed, NFR-3)
The main user finds complicated tech hard: the `simple-ux` skill has the full UX rules and checks. The rules below are the code side.
- Tap targets are at least 44px (`--tap-min`); main buttons are about 56px. Use the colors in the CSS variables, which cover light and dark mode. Don't rely on color alone.
- Destructive or final actions use `twoTapConfirm`, with a clear armed label ("Tap again to delete trip"). Never use a browser `confirm()`.
- Errors are visible inline (`.error`, `role="alert"`). A failed tap must never look like "nothing happened".
- Inputs are ≥16px so iOS doesn't zoom. Respect safe-area insets.
- Every screen works offline (NFR-1). Don't make a network call.

## Tests
- `npm test` uses Node's test runner: `tests/*.test.mjs`. Storage tests use `fake-indexeddb` with a fresh database name per test.
- `npm run test:e2e` uses Playwright: `e2e/*.spec.mjs`, iPhone 13 size, timezone `Pacific/Honolulu`, locale `en-US`, GPS faked over Maui, service workers blocked.
  - Locally it drives **installed Chrome**, because WebKit isn't supported on this macOS. **CI runs real WebKit and Chromium.** Don't claim Safari was tested locally.
  - Use roles and labels for locators (`getByRole("button", { name: "Delete trip" })`), and CSS classes only for layout pieces.
  - `page.clock.setFixedTime(...)` lets you log trips "in 2025". The faked GPS reading keeps real time, so whether a location is saved depends on the fake date: a date in the past still saves one, a date in the future saves none. Test locations without the fake clock, and test "no location" with `test.use({ permissions: [] })`.
  - Map tests block `https://tile.openstreetmap.org/**` with `page.route`, so they never contact OpenStreetMap (`e2e/map.spec.mjs`).
  - The logging screen's "N logged" count is the reliable sign that a tap was saved.
- A screen change isn't done until `npm run check` passes.

## Seeing your change
Put a throwaway Playwright spec in the session's scratchpad folder, copy it into `e2e/` to run it, and delete it right after. Have it take `page.screenshot` at iPhone size, and also call `page.emulateMedia({ colorScheme: "dark" })`. Then look at the images. For a by-hand check, `npm run dev` serves on :8080 with live reload (DEV_SETUP §2).

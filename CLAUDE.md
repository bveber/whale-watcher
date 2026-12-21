# Whale Watch Log

A phone web app (installable PWA) for logging whale behaviors during whale-watching trips, then reviewing past trips. Plain HTML/CSS/JS in `web/`, with no framework and no build step. The one runtime library, Leaflet for the map, is copied into `web/vendor/` (D-010). It is offline-first, and data lives on the phone in IndexedDB.

**The owner is not a developer.** They write requests in plain language, approve specs, test on a real phone and merge PRs. Write to them in plain language: short sentences, real UI labels in **bold**, no unexplained jargon. Be exact about what was and wasn't tested.

## Read first
- `whale-watch-docs/REQUIREMENTS.md`: what the app does (FR-/NFR- IDs)
- `whale-watch-docs/WORKFLOW.md`: how work flows (spec → approve → implement → PR)
- `whale-watch-docs/OPEN_QUESTIONS.md` and `DECISIONS.md`: what is undecided, and what was decided (D-NNN)
- `whale-watch-docs/DEV_SETUP.md`: running, testing and phone testing
- `specs/NNN-*.md`: one per feature or bugfix. The newest one shows the current house style.

## Hard rules
1. **No implementation code without an approved spec.** A spec's Status must be `Approved`. New requests go through the `write-spec` skill. If a plan turns out wrong mid-way, stop, update the spec and ask.
2. **Never invent answers to open questions.** Put them in the spec with a proposed assumption and let the owner decide. Record answers in `DECISIONS.md`.
3. **Keep the docs true.** A behavior change ships with its `REQUIREMENTS.md` edit. The spec's tasks and "Implementation notes" match what was built.
4. **No new dependencies, frameworks or build tools** without a decision in `DECISIONS.md` (D-002). Dev-only test tools are the exception, and still need the owner's OK.
5. **Offline always works (NFR-1).** Every file under `web/` is listed in `PRECACHE_URLS` in `web/sw.js`, and `CACHE_VERSION` is bumped whenever that list changes.
6. **Data safety (NFR-4).** Writes commit before the UI shows them. Deletes are soft (`deletedAt` + `updatedAt`). At most one trip is in progress on each phone (D-008). A sighting's time and GPS location are never edited.
7. **`npm run check` passes** before anything is committed as done.
8. **Git:** work on the spec's branch (`NNN-slug-claude`), never on `main`. Commit and push through the `github-helper` skill. Every push Claude makes is preceded by the `tidy` skill, and a hook in `.claude/settings.json` enforces this. Never merge PRs and never force-push `main`.

## Commands
```
npm install          # test tools only
npm run dev          # http://localhost:8080, live reload, no offline cache
npm start            # production-like, offline cache on
npm test             # unit tests (seconds)
npm run test:e2e     # Playwright flows at iPhone size (local: Chrome; CI: WebKit + Chromium)
npm run check        # both
```

## Map
- `web/js/app.js`: storage and routes. `router.js`: hash routes. `dom.js`: `h()` element builder.
- `web/js/db.js`: `Store` (IndexedDB). `trips.js`: pure, unit-tested logic. `ui.js`: sheets, headers, two-tap confirm.
- `web/js/screens/`: home, setup, logging, review, map, backup. `event-editor.js`: the shared sighting edit sheet, and the pop-up after **Other**.
- `web/js/config/`: the behavior buttons (labels, order, colors), boat time slots and crew names (D-006). `crew-fields.js`: the shared Captain and Mate dropdowns. `trip-extras.js`: the star, Trip notes and the Trip ended panel.
- `tests/` (unit), `e2e/` (Playwright), `.github/workflows/` (CI, the live site on GitHub Pages, PR previews).

Code conventions, UI rules and testing pitfalls are in the `web-app-conventions` skill. Load it before writing code.

## Skills (`.claude/skills/`)
`write-spec` · `implement-spec` · `github-helper` · `tidy` · `spec-pr` · `web-app-conventions` · `simple-ux`. Their descriptions say when each applies.

**The main user is an elderly woman who finds complicated tech hard.** Every screen stays very simple. The current interface passed a UX test with her, so it is the baseline. Load `simple-ux` for any spec or code that touches a screen.

## Style
- Code: 2-space indentation, double quotes, semicolons, trailing commas, lines up to about 120 characters (see `.editorconfig`). Comments explain *why* and cite IDs (`FR-12`, `D-003`). Don't narrate *what* the code does.
- Commits: an imperative summary line; a body citing the spec and FR IDs; one logical change per commit.
- Docs: plain language for the owner. A fact lives in one doc; the others link to it.

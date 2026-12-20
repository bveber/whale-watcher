---
name: implement-spec
description: Build an approved Whale Watch Log spec task by task. Checks approval, makes one commit per task, writes tests, updates the offline cache and keeps the spec and project docs in sync. Use when the owner approves a spec or asks to "build", "implement" or "start on" spec NNN.
---

# Implement an approved spec

## Gate
Open `specs/NNN-*.md`. If Status isn't `Approved` (or `In Progress`), stop and use `write-spec` instead. Set Status to `In Progress` and work on the spec's branch.

## Loop: one task, one commit
For each unchecked task, in order:
1. Read the code you will touch, in full. Follow the `web-app-conventions` skill.
2. Write the change **and its tests together**:
   - pure logic goes in `web/js/trips.js`, tested in `tests/trips.test.mjs`;
   - storage goes in `web/js/db.js` (`Store`), tested in `tests/db.test.mjs` (fake-indexeddb);
   - screens and flows are tested in `e2e/*.spec.mjs` (Playwright at iPhone size).
3. Run `npm test`, plus `npx playwright test` when a screen changed.
4. Commit using the `github-helper` commit rules, with the spec and FR IDs in the body. Tick the task in the spec.

## Things that are easy to forget
- **New or removed file under `web/`:** update `PRECACHE_URLS` in `web/sw.js` **and bump `CACHE_VERSION`**. The smoke test catches a missing module, but not a forgotten bump.
- **Data shape:** IndexedDB is at `DB_VERSION` 2 (spec 003 added `outbox` and `meta`). Any new store or index needs a version bump and an upgrade path. Prefer no schema change.
- **Cloud backup:** every trip or event write must queue the record in the `outbox` in the same transaction (`queue()` in `db.js`), or the change never goes online.
- **Deletes are soft** (`deletedAt` + `updatedAt`). Every "list" path filters out deleted records.
- **Only one trip is in progress on each phone** (D-008): any path that starts, continues or restores a trip must keep that true, and must leave other phones' trips (`onThisPhone`) alone.
- **A sighting's time and GPS location are never edited** (D-003, D-004).
- **Home's FR-1 e2e test** asserts the exact buttons. Update it when Home changes.

## When the plan is wrong
If you find mid-way that the approved plan won't work, or would need a visible behavior change:
- **Stop.**
- Update the spec.
- Ask the owner about just that part.

Small internal changes that nobody can see go in the spec under **"Implementation notes (found while building)"**, and in your report.

## Finish
1. `npm run check`: all green. Then screenshot new and changed screens at phone size, in light and dark mode and with large text, and check them against the `simple-ux` rules. See `web-app-conventions` → "Seeing your change".
2. Docs commit:
   - `DECISIONS.md`: a new D-NNN for the spec's answers, newest first;
   - `OPEN_QUESTIONS.md`: remove the resolved OQs;
   - `REQUIREMENTS.md`: behavior, FR text and the §4 data model (add a new FR-NN if the spec created a capability);
   - `DEV_SETUP.md`: the §2 file table, the §3.1 e2e list and the §3.5 phone checklist;
   - the spec: tick the tasks and add implementation notes.
3. Report to the owner in plain language: what they can now do, what changed beyond the spec, and test results. Be honest that local e2e runs Chrome only, and that real WebKit runs in CI. Then offer the next step: push and open the PR (`github-helper`, then `spec-pr`), which runs `tidy` first.

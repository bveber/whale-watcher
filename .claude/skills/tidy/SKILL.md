---
name: tidy
description: Tidy the commits about to be pushed in Whale Watch Log, without changing behavior. Reduce complexity, fix formatting to match the house style, cut excessive code comments, and make sure the markdown docs (whale-watch-docs/, specs/) are accurate for the change. Runs before every `git push` (a project hook enforces it). Also use when asked to "tidy", "clean up" or "polish" recent work.
---

# Tidy before push

A behavior-preserving clean-up pass over **the commits being pushed**, not the whole repo. Output: at most one extra commit, `Tidy: …`, plus the reviewed-HEAD marker that lets the push through.

## 1. Find the range

```bash
git rev-parse --abbrev-ref @{u} 2>/dev/null   # upstream, if the branch was pushed before
```
- With an upstream: review `@{u}..HEAD`.
- Without one (first push): review `main..HEAD`.
- List the files with `git diff --stat <range>` and read each changed file **in full**, not just the hunks, so you judge the code in context.

If the range touches only docs, or nothing at all, skip to step 4.

## 2. Code: complexity and formatting (web/, tests/, e2e/, scripts/)

Change only code that the range added or modified. Never reformat untouched files or lines.

**Complexity.** Look for:
- duplicated logic that already exists in a helper (`trips.js`, `ui.js`, `dom.js`, `event-editor.js`): reuse it;
- functions that grew branches or flags for a single caller, and needless indirection or abstraction;
- dead code: unused imports, exports, parameters, CSS classes, and test helpers;
- state kept in two places when one would do;
- a pure calculation that could be a unit-tested helper in `trips.js` instead of sitting inside a screen.

**Formatting.** There is no formatter. Match the existing style, which `.editorconfig` also encodes:
- 2-space indentation, double quotes, semicolons, trailing commas in multi-line literals and calls;
- lines up to about 120 characters (a few existing longer ones are fine);
- ES modules with named exports. No framework or build step (D-002).
- CSS: keep the existing `/* ---------- Section ---------- */` blocks and the CSS variables. No hard-coded colors.

Do not add dependencies or tooling, such as a formatter or linter, as part of a tidy. Suggest them to the owner instead.

## 3. Comments: less, but better

Remove:
- comments that restate the code (`// set the title`, `// loop over events`);
- stale comments that no longer match the code;
- commented-out code;
- change narration (`// changed for spec 005`, `// new:`). That belongs in commit messages.

Keep, or add only if missing:
- the **why** behind non-obvious decisions: crash safety, iOS/Safari quirks, history and back-gesture handling, sync-ready soft deletes;
- requirement and decision IDs (`FR-12`, `D-003`, `Q5`) where they explain a rule;
- one short header comment per module saying what it is for.

A helper's doc comment is one line unless its contract is subtle.

## 4. Markdown docs: accurate and current

Check each item that the range affects:
- **`specs/NNN-*.md`** for the branch: tasks ticked as done; Status correct (`In Progress` while building, `In Review` once a PR is open); "Implementation notes" record every deviation from the approved plan.
- **`whale-watch-docs/REQUIREMENTS.md`**: any behavior change is reflected and FR IDs match. The data model in §4 matches `db.js`.
- **`whale-watch-docs/DECISIONS.md` / `OPEN_QUESTIONS.md`**: answered questions are moved to a D-NNN entry, never left in both files.
- **`whale-watch-docs/DEV_SETUP.md`**: the file table (§2), the list of e2e flows (§3.1) and the real-phone checklist (§3.5) cover new screens and flows. Commands and paths still work.
- **`whale-watch-docs/README.md`**: the code layout is still correct.

Docs are for the project owner, a non-specialist. Use short sentences, plain words and concrete UI labels (**Delete trip**, not "the destructive action"). Trim repetition: a fact lives in one doc and the others point to it.

## 5. Verify, commit, mark

1. Run `npm run check`. Unit and e2e tests must pass. If a tidy change breaks a test, revert that change rather than editing the test to fit.
2. If anything changed, make one commit: `Tidy: <what, in a few words>`, with a body listing the kinds of change, and the attribution trailer the session requires. Don't amend or squash earlier commits.
3. Record the reviewed HEAD (this is what lets the push through). Chain it to the test run itself, never to a `grep` of its output, so a failing run can't write it:
   ```bash
   npm run check && git rev-parse HEAD > "$(git rev-parse --git-path claude-tidy-reviewed)"
   ```
   If a known-flaky test fails, rerun it and name it in your report. Don't write the marker by hand.
4. Re-run the push that was blocked, if there was one.
5. Report in 3–6 bullets: what you changed, and anything you noticed but left alone because it would change behavior. Offer those as follow-ups.

## Never, in a tidy
- Change behavior, UI text, stored data shapes, or test expectations.
- Touch `archive/`, `node_modules/`, `.github/` workflows, or the `gh-pages` branch.
- Edit an approved spec's decisions (the Owner answer column). Add implementation notes instead.
- Skip the marker or write it before `npm run check` passes.

---
name: simple-ux
description: Keep Whale Watch Log very simple to use for its main user, an elderly woman who finds complicated tech hard. Rules every screen must follow, a check for specs and finished screens, and how to suggest UX improvements. Use when writing or revising a spec that touches any screen, when building or reviewing UI under web/, when the owner asks about usability or UX, or with `/simple-ux`.
---

# Simple UX for the main user

## Who we design for
The main user is an **elderly woman who finds complicated tech hard**. She uses the app on a phone, on a moving boat, often in bright sun, sometimes with wet hands. If something could confuse her, it is a bug.

**The current interface has passed a UX test with her** (owner, 2026-12-19). It is the baseline:
- Keep what works. Don't redesign, rename or move things she already knows without a reason the owner approves.
- A change must be **at least as simple** as what it replaces. When in doubt, choose the option with fewer words, fewer choices and fewer taps.
- New screens should look and behave like the existing ones: the same buttons, headers, sheets and wording.

## The rules
These describe what the passing interface already does. Every screen keeps to them.

**One thing at a time**
1. Each screen has one job and one obvious next step, usually one big button.
2. Few choices at once: about 6 big buttons at most, except the 12-button behavior grid she already knows.
3. Every extra step or tap needs a reason. If a choice is optional, she must be able to tap straight past it.

**Words**
4. Plain words she would say herself, such as **Log a trip**, **Review**, **End trip** or **‹ Back**. No tech words (sync, upload, cache, data, settings, permissions, error codes). Don't add new ones.
5. Buttons say what happens, as a verb: **Start trip**, not "OK" or "Submit".
6. Messages are short. An error says what went wrong in everyday words and what to do next: "Couldn't save "Breach". Please tap it again."
7. Optional fields say "(optional)" in their label.

**Seeing and tapping**
8. Big targets: main buttons about 56 px tall, nothing below 44 px (NFR-3). Leave space between buttons so a shaky tap can't hit the wrong one.
9. Big, high-contrast text: inputs at least 16 px, main labels larger. Text stays readable when the phone's text size is turned up.
10. Color is never the only cue: every button has a text label.
11. Every tap shows a response at once, such as the flash and "N logged" on the logging screen.

**Safety and calm**
12. Nothing important is lost from one tap. Ending or deleting takes a second tap with a clear label ("Tap again to delete trip"), and Undo is offered where possible.
13. No time limits. Nothing disappears or acts by itself while she is reading (the Undo bar has no timer).
14. Changes save by themselves, and the screen says so ("Changes save automatically"). There is no Save button to forget.
15. There is always a visible way back (**‹ Back**, **‹ Home**), and the phone's Back gesture does the same thing.
16. No hidden gestures. Swipes, long presses and double taps are never the only way to do something.
17. A pop-up asks at most one question, with at most two clear choices plus Cancel.

**Typing**
18. Prefer a choice to typing. A list or dropdown beats a text box, and familiar phone controls (iPhone dropdowns and time wheels) are fine.
19. Where typing is needed, start with good defaults so she rarely has to type.

## When writing or revising a spec
- Go through the rules for every screen the spec adds or changes. If a request would break one, say so in the spec as an open question, with a simpler option as the proposed assumption. **The owner decides**; never quietly change what was asked.
- Describe the screens in her terms: what she sees, what she taps, how many taps, and what happens if she taps the wrong thing.
- Count the taps for the main path (for example, Home → **Log a trip** → **Kai** → **9:50 AM** → **Start trip**), and name any tap the change adds.

## When building or reviewing UI
1. Reuse the existing pieces (`.btn`, `screenHeader`, `openSheet`, `twoTapConfirm`, `field`) so new screens match the ones she knows. See `web-app-conventions`.
2. Take screenshots at iPhone size, as `web-app-conventions` → "Seeing your change" describes:
   - light and dark mode;
   - a Safari tab (390×664) and the Home Screen app (390×800);
   - large text: set `document.documentElement.style.fontSize = "125%"` before the screenshot, since Playwright can't change the phone's text size.
3. Look at each image against the rules: one obvious next step? Labels plain and readable? Anything cut off, cramped or too close together?
4. Fix what breaks a rule before calling the task done. Record anything you couldn't fix in the spec's "Implementation notes" and in your report.

## Suggesting improvements
Look for chances to make things simpler for her as you work, but don't build them unasked. CLAUDE.md rule 1 still holds: no code without an approved spec.
- List suggestions at the end of your report, under **UX ideas**: one plain sentence each, saying what she would notice. For example: "The **Captain** list could remember the last captain, so most trips need no choice."
- Rank them by how much they help her, and keep the list short (3 at most).
- If the owner wants one, it goes through `write-spec` like any other request.

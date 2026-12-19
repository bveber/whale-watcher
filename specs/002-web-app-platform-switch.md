# Spec 002 — Switch platform to a mobile web app; archive the iOS scaffold

| | |
|---|---|
| **Status** | Done (merged in PR #1) |
| **Type** | Feature (platform change) |
| **Branch** | `002-web-app-platform-switch-claude` (branched from `001-home-screen-emulations-claude`, which has no PR yet) |
| **Requirements touched** | FR-1, FR-25, FR-26, FR-27, NFR-1, NFR-3, NFR-5, NFR-6 |
| **Owner request (verbatim)** | "I decided I want to make this a web app instead of an iPhone app. Please archive the webapp code (in case I come back to it) and refactor it to work on a phone browser" |

> **Process note:** the owner directed the implementation in the same request, so this spec was written alongside the work rather than approved beforehand. It records what was done and the assumptions made, for owner review. "Archive the webapp code" was read as "archive the iOS app code", since no web code existed yet.

## 1. Interpretation

Replace the native SwiftUI iPhone scaffold from spec 001 with an equivalent web app that works well in a phone browser, while keeping the iOS code recoverable.

After this ships:
- The iOS Xcode project and its iOS-specific `DEV_SETUP.md` live unchanged under `archive/ios/`, with a README explaining how to revive them. Git history is preserved through `git mv`.
- `web/` contains a phone-first web app that opens straight to the Home screen with the two FR-1 placeholder actions, **Log a trip** and **Review** (same scope as spec 001: no navigation, no data).
- The app is an installable PWA: it can be added to the Home Screen, opens full-screen in portrait, and loads offline after the first visit (NFR-1).
- `whale-watch-docs/DEV_SETUP.md` is rewritten for the web: local dev server, phone emulation, testing on a real phone, and publishing over HTTPS.

### Out of scope
- Any navigation, data model, or persistence (unchanged from spec 001).
- Choosing a UI framework or bundler (deferred until a spec needs one).
- Enabling GitHub Pages in the repo settings or pushing/deploying (owner action).

## 2. Open questions / assumptions

| # | Question | Assumption made | Owner answer |
|---|----------|-----------------|--------------|
| 1 | Tech stack for the web app? | Plain HTML/CSS/JS ES modules, no framework or build step; Node only for the dev server and tests. | |
| 2 | Browser support floor? | iOS Safari 16.4+ (when Web Push and full Home Screen app manifest support landed) and current Android Chrome. | |
| 3 | Hosting for real-device testing? | GitHub Pages via an Actions workflow on push to `main`. Netlify, Cloudflare Pages and Vercel are documented as alternatives. | |
| 4 | Storage eviction on iOS (affects FR-25 later) | Raised as **OQ-10**; nothing to decide until persistence lands. | |

## 3. Technical details

- `web/index.html`: static Home screen markup, so the first paint needs no JavaScript. It sets the viewport (`viewport-fit=cover`), theme color, manifest and Apple Home Screen meta tags.
- `web/css/styles.css`: mobile-first; `100dvh` layout; safe-area insets; buttons at least 56px tall (NFR-3 requires at least 44px); `touch-action: manipulation` removes the tap delay; pull-to-refresh is disabled to prevent accidental reloads; dark mode via `prefers-color-scheme`.
- `web/sw.js`: precaches the app shell, serves stale-while-revalidate for same-origin GETs, and sends all navigations to the cached `index.html`. Registered only in secure contexts.
- `web/manifest.webmanifest` + `web/icons/`: standalone display, portrait orientation, an SVG icon plus PNGs at 192, 512 (also maskable) and 180 (apple-touch-icon).
- `scripts/serve.mjs`: zero-dependency static server bound to `0.0.0.0` that prints LAN URLs, with protection against path traversal.
- `tests/smoke.test.mjs` (`npm test`): checks that the Home screen has exactly the two FR-1 buttons, the phone meta tags are present, the manifest is valid and its icons exist, and every precached file exists.
- `.github/workflows/pages.yml`: runs the tests, then deploys `web/` to GitHub Pages.

## 4. Task list

- [x] Move `WhaleWatchLog/` and the iOS `DEV_SETUP.md` to `archive/ios/` and add `archive/ios/README.md`
- [x] Build the web Home screen (FR-1) with phone-first CSS (NFR-3, NFR-5)
- [x] Add the PWA manifest, icons and offline service worker (NFR-1)
- [x] Add the dev server and smoke tests
- [x] Add the GitHub Pages deploy workflow
- [x] Rewrite `DEV_SETUP.md` for the web app
- [x] Record D-002 and add OQ-10; update REQUIREMENTS.md (overview, FR-25/26/27, NFR-1/3/5/6) and the docs README
- [x] Verify: `npm test` passes; the dev server serves every asset with correct MIME types and blocks path traversal; headless Chrome renders the layout correctly at 390px and 320px widths
- [ ] Owner: verify on a real phone (enable Pages per DEV_SETUP §4.1, then Add to Home Screen, then confirm it launches offline)
- [x] Raise a PR referencing specs 001 and 002 (PR #1)

## 5. Approval

- Owner approval: ☐

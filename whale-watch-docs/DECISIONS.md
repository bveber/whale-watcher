# Decisions Log

Resolved decisions, newest first. When an item from `OPEN_QUESTIONS.md` is answered, record it here with the format below and delete it from the open list.

Format:

```
## D-NNN — Title (YYYY-MM-DD)
**Resolves:** OQ-N (if applicable)
**Decision:** …
**Rationale:** …
**Affects:** FR/NFR IDs, files
```

---

## D-002 — Switch platform from native iOS to mobile web app (2026-12-19)
**Resolves:** — (owner direction; supersedes D-001)
**Decision:** Build Whale Watch Log as a mobile web app (installable PWA) that runs in a phone browser instead of a native SwiftUI iPhone app. Plain HTML/CSS/JavaScript in `web/` with no framework and no build step; a service worker caches the app shell for offline use; a GitHub Pages workflow publishes it over HTTPS for real-device testing. The spec 001 iOS scaffold (Xcode project + its DEV_SETUP) is archived unchanged in `archive/ios/`.
**Rationale:** Owner decision. Side benefits: no Apple signing, 7-day re-install limit, or Xcode-version constraints (the reason for D-001's iOS 16 floor); testers install from a URL; works on Android too. Framework-free keeps the scaffold tiny and dependency-free. Revisit (e.g. adopt a framework/bundler) when a spec's UI complexity justifies it.
**Trade-offs accepted:** iOS Safari can evict website storage after ~7 days of non-use unless installed to the Home Screen (tracked as OQ-10); geolocation and service workers require HTTPS; no App Store presence.
**Affects:** NFR-1, NFR-3, NFR-5, NFR-6, FR-25, FR-26, FR-27, REQUIREMENTS.md overview, DEV_SETUP.md, specs/001-home-screen-emulations.md, specs/002-web-app-platform-switch.md

## D-001 — Tech stack for spec 001 (2026-09-19) — *Superseded by D-002*
**Resolves:** OQ-5
**Decision:** Swift + SwiftUI, iOS 16+ deployment target (lowered from the originally proposed 17+), iPhone only, portrait only. Local persistence framework (SwiftData vs. Core Data) deferred until a spec introduces the data model.
**Rationale:** The dev machine only has Xcode 14.0.1 / iOS 16 SDK and no CI exists to build with a newer toolchain, so 17+ isn't buildable/verifiable here. Owner confirmed the first real user is on iOS 18 and others 20+, so this is a build-toolchain constraint, not a user-facing one. No dependency fallout: SwiftData (iOS 17+ only) was already deferred, so nothing currently in scope requires 17+.
**Affects:** FR-1, NFR-5, specs/001-home-screen-emulations.md, whale-watch-docs/REQUIREMENTS.md

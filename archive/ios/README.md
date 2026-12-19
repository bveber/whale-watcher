# Archived: native iOS (SwiftUI) app

**Archived 2026-12-19.** The project switched from a native iPhone app to a mobile web app (see `whale-watch-docs/DECISIONS.md`, D-002). The active app now lives in `web/`.

This folder keeps the iOS scaffold from spec 001 exactly as it was, in case native iOS is revisited:

| Path | What it is |
|---|---|
| `WhaleWatchLog/` | Xcode project: SwiftUI app (iOS 16+) that launches to a Home screen with "Log a trip" and "Review" placeholder buttons, plus an XCTest smoke test. |
| `DEV_SETUP.md` | How to run it in the iOS Simulator and install it on a real iPhone (free personal-team signing / TestFlight). |

## Reviving it

1. Move the project back to the repo root: `git mv archive/ios/WhaleWatchLog WhaleWatchLog`.
2. Follow `DEV_SETUP.md` here (paths in it assume the project is at the repo root).
3. Record the platform change in `DECISIONS.md` and update NFR-5 in `REQUIREMENTS.md`.

The git history before the move is also intact: `git log --follow archive/ios/WhaleWatchLog/WhaleWatchLog/HomeView.swift`.

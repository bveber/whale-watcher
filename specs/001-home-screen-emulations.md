# Spec 001 — Home screen scaffold + local emulation & device testing doc

| | |
|---|---|
| **Status** | Done (merged in PR #1; iOS code archived per D-002) |
| **Type** | Feature |
| **Branch** | `001-home-screen-emulations-claude` |
| **Requirements touched** | FR-1, NFR-5 |
| **Owner request (verbatim)** | "I want to standup an app that only navigates to the home screen and creates a document describing how emulation will be done for local development and how this app will be published for initial user testing on a real device." |

> **Superseded platform (2026-12-19):** the iOS implementation from this spec is archived in `archive/ios/`. The same Home screen scope now lives in the web app; see D-002 and `specs/002-web-app-platform-switch.md`.

## 1. Interpretation

This is the project's bootstrap spec: it stands up a buildable, runnable iOS app skeleton and produces the project's first piece of developer-facing documentation. Concretely, after this ships:

- A new Xcode project exists (Swift + SwiftUI, per NFR-5) that builds and launches to a single **Home screen** (FR-1). The home screen shows the two primary actions from FR-1 — **Log a trip** and **Review** — as static, non-functional buttons/placeholders. No other screen exists yet.
- Tapping either button does **not** navigate anywhere in this spec (boat selection, live logging, and Review are all out of scope — future specs per FR-3–FR-24). A tap may no-op or show a "coming soon" state; exact behavior is an implementation detail, not a requirement.
- FR-2 ("Resume trip" affordance) is out of scope — there is no trip data model yet, so there is nothing to resume.
- A new markdown document (`whale-watch-docs/DEV_SETUP.md`) explains, for a developer with no prior context:
  1. How to run the app in the iOS Simulator (emulation) for local development.
  2. How to install and run the app on a real, physical iPhone for initial user testing (developer/ad-hoc signing — not App Store or public TestFlight distribution).

### Out of scope for this spec
- Any navigation beyond the home screen (boat selection, logging, review, etc.)
- Any data model or persistence (Trip/Event/BehaviorType) — that begins in a later spec
- Public/App Store distribution, TestFlight external testing groups, or CI/CD pipelines
- Automated UI/unit tests beyond a trivial smoke test that the home screen renders

## 2. Open questions / assumptions

| # | Question | Proposed assumption if unanswered | Owner answer |
|---|----------|-----------------------------------|--------------|
| 1 | (OQ-5) Tech stack confirmation — Swift + SwiftUI, local persistence framework, min iOS version | Swift + SwiftUI, iOS 17+ deployment target, iPhone only, portrait only (matches NFR-5). Persistence framework (SwiftData vs Core Data) is deferred — not needed until a spec introduces the data model. | **iOS 16+** instead of 17+ — the dev machine only has Xcode 14.0.1 / iOS 16 SDK, and no CI exists to build with a newer toolchain. First real user is on iOS 18, other likely users on 20+, so this is not a functionality constraint, only a build-toolchain one; SwiftData (iOS 17+) was already deferred, so no dependency conflicts. Persistence choice remains deferred, will exclude SwiftData if still on iOS 16 by then. Rest of proposal (Swift + SwiftUI, iPhone only, portrait only) approved as proposed. |
| 2 | Should the Home screen's two buttons be visually final (styled per NFR-3 outdoor usability) or purely structural placeholders for this scaffold spec? | Structural placeholders only (system font/button styling); visual polish is deferred to the spec that implements real navigation, to avoid rework. | Approved as proposed |
| 3 | Real-device testing method: Apple Developer Program (paid, $99/yr, enables ad-hoc/TestFlight) vs. free personal-team signing (7-day certificate expiry, simulator + local device only, no TestFlight)? | Document both paths in DEV_SETUP.md; default the "quick start" instructions to free personal-team signing (no cost, works immediately) and note the Apple Developer Program path as the recommended upgrade once ready for multi-tester TestFlight distribution. | Approved as proposed |
| 4 | Bundle identifier / app display name for the Xcode project | `com.whalewatch.log` / "Whale Watch Log" — placeholder, trivially renameable later | Approved as proposed |

This spec touches **OQ-5** directly (it is the first spec to create the Xcode project, so the stack choice must be made now). If the owner answers OQ-5 differently before approval, this spec's task list updates accordingly and the answer moves to `DECISIONS.md`.

## 3. Technical details

### UI / navigation
- New SwiftUI App target, entry point `WhaleWatchLogApp.swift`, whose `WindowGroup` root view is `HomeView`.
- `HomeView`: a `VStack` with the app title/logo placeholder and two buttons, "Log a trip" and "Review" (FR-1), each ≥44pt touch target per NFR-3 even in this placeholder state. No `NavigationStack` destinations are wired up.
- Single storyboard-free, SwiftUI-only app (no UIKit scenes) to keep the scaffold minimal.

### Data model
None. No entities are introduced in this spec.

### Logic & edge cases
- App must launch directly to `HomeView` with no splash/login/onboarding screens (nothing in REQUIREMENTS.md calls for one).
- Offline-first (NFR-1) is trivially satisfied — the app makes no network calls.
- No crash-safety/data-safety concerns yet (NFR-4) since there is no data to persist.

### Testing approach
- Manual: build and run in Simulator; confirm app launches directly to Home screen showing both buttons.
- Manual: build and run on a real device via Xcode's "Run" with a personal-team signing identity; confirm same behavior on-device.
- One trivial XCTest/SwiftUI preview smoke test asserting `HomeView` renders both button labels ("Log a trip", "Review").

### Documentation deliverable — `whale-watch-docs/DEV_SETUP.md`
Contents:
1. **Prerequisites** — Xcode version, macOS version, Apple ID (free or paid Developer Program).
2. **Local emulation (Simulator)** — cloning the repo, opening the `.xcodeproj`/`.xcodeproj` workspace, selecting an iPhone simulator target, Cmd+R to run. Notes on which simulator iOS versions satisfy the NFR-5 iOS 16+ target.
3. **Running on a real device for initial user testing**:
   - Connecting a physical iPhone via cable or Wi-Fi debugging, enabling Developer Mode on-device (iOS 16+ requirement).
   - Signing the app with a personal-team (free) Apple ID for local install, including the 7-day re-install limitation and how to re-run when it expires.
   - Upgrade path: enrolling in the Apple Developer Program and using TestFlight internal testing once ready to distribute to testers who aren't physically handing you their phone.
4. **Troubleshooting** — common signing/provisioning errors and fixes.

## 4. Task list

- [x] Create new Xcode project (SwiftUI App template, iOS 16+ deployment target, iPhone-only, portrait-only per NFR-5)
- [x] Implement `HomeView` with "Log a trip" and "Review" placeholder buttons (FR-1), ≥44pt targets (NFR-3)
- [x] Wire `WhaleWatchLogApp` entry point to launch directly to `HomeView`
- [x] Add smoke test asserting Home screen renders both button labels
- [x] Verify app builds and runs in iOS Simulator
- [ ] Verify app builds and runs on a physical iPhone via personal-team signing — **not done**: this sandboxed dev environment has no physical iPhone or code-signing identity attached; needs manual verification by the owner using `whale-watch-docs/DEV_SETUP.md` §3.2
- [x] Write `whale-watch-docs/DEV_SETUP.md` covering Simulator emulation and real-device testing (see §3 outline)
- [x] Record OQ-5 answer in `DECISIONS.md` and remove it from `OPEN_QUESTIONS.md` once owner confirms
- [x] Update `REQUIREMENTS.md` if any behavior deviates from FR-1/NFR-5 as written (NFR-5 iOS version lowered to 16+, see D-001)
- [x] Raise PR referencing this spec and FR-1, NFR-5 (PR #1, together with spec 002)

## 5. Approval

- Owner approval: ☑ Approved with all default answers to open questions (2026-09-19)

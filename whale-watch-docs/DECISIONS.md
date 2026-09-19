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

## D-001 — Tech stack for spec 001 (2026-09-19)
**Resolves:** OQ-5
**Decision:** Swift + SwiftUI, iOS 16+ deployment target (lowered from the originally proposed 17+), iPhone only, portrait only. Local persistence framework (SwiftData vs. Core Data) deferred until a spec introduces the data model.
**Rationale:** The dev machine only has Xcode 14.0.1 / iOS 16 SDK and no CI exists to build with a newer toolchain, so 17+ isn't buildable/verifiable here. Owner confirmed the first real user is on iOS 18 and others 20+, so this is a build-toolchain constraint, not a user-facing one. No dependency fallout: SwiftData (iOS 17+ only) was already deferred, so nothing currently in scope requires 17+.
**Affects:** FR-1, NFR-5, specs/001-home-screen-emulations.md, whale-watch-docs/REQUIREMENTS.md

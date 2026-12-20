# Whale Watch Log — Project Documentation

A mobile web app (installable PWA, runs in a phone browser) for chronicling whale watching trips: log whale behaviors in real time during a trip, then review past trips.

This folder is the source of truth for the project. All feature work and bugfixes flow through the spec-driven process defined in `WORKFLOW.md`.

## Contents

| File | Purpose |
|------|---------|
| `REQUIREMENTS.md` | Product requirements with stable IDs (FR-x, NFR-x). The canonical description of what the app does. |
| `WORKFLOW.md` | The spec-driven development process: how features/bugfixes are proposed, planned, approved, implemented, and reviewed. |
| `OPEN_QUESTIONS.md` | Decisions not yet made. Agents must not invent answers to these — ask or flag instead. |
| `DECISIONS.md` | Log of resolved decisions (lightweight ADRs). When an open question is answered, it moves here. |
| `DEV_SETUP.md` | Running the web app locally, emulating a phone, and publishing it for testing on real phones. |
| `specs/` | One spec file per feature or bugfix, produced via the workflow. |
| `specs/templates/FEATURE_SPEC.md` | Template the agent fills out for a new feature. |
| `specs/templates/BUGFIX_SPEC.md` | Template the agent fills out for a bugfix. |

## Ground rules for AI coding agents

1. Read `REQUIREMENTS.md`, `OPEN_QUESTIONS.md`, and `DECISIONS.md` before planning any task.
2. Never implement anything without an approved spec (see `WORKFLOW.md`).
3. Reference requirement IDs (e.g., FR-12) in specs, commits, and PR descriptions.
4. If a task touches an item in `OPEN_QUESTIONS.md`, surface it in the spec's "Open questions / assumptions" section rather than silently deciding.
5. Keep specs and requirements in sync: if an implementation changes behavior, the PR must include the corresponding edit to `REQUIREMENTS.md`.

The full rules for agents, including data-safety, offline and git rules, are in [`CLAUDE.md`](../CLAUDE.md) at the repo root.

## Claude Code skills and hooks

Project skills live in `.claude/skills/` and Claude uses them automatically; the owner can also type `/name`:

| Skill | For |
|---|---|
| `write-spec` | Turning a request into a spec and revising it until approved |
| `implement-spec` | Building an approved spec, one commit per task |
| `github-helper` | Committing and pushing (the owner's day-to-day git command) |
| `tidy` | The clean-up pass before every push: simpler code, house formatting, fewer but better comments, current docs |
| `spec-pr` | Opening the pull request for a spec, and marking it Done after merge |
| `web-app-conventions` | Reference for how the app's code and tests are built |

A hook in `.claude/settings.json` blocks any `git push` that Claude runs until `tidy` has reviewed the commits being pushed. Pushes typed in a terminal aren't checked.

## Code layout

- `web/` — the app (static HTML/CSS/JS PWA; see `DEV_SETUP.md`). Behaviors, boat time slots and crew names are configured in `web/js/config/`.
- `tests/` (unit), `e2e/` (Playwright UX flows), `scripts/` (dev server), `package.json`: run `npm run check` (see DEV_SETUP §3).
- The native SwiftUI scaffold from spec 001 is no longer in the repo; it is in the Git history before D-005 (see D-002, D-005).

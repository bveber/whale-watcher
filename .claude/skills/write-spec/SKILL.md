---
name: write-spec
description: Turn an owner request for Whale Watch Log into a spec (feature or bugfix) per whale-watch-docs/WORKFLOW.md, and revise it with the owner's answers until approved. Use for any new feature, change or bug report ("can you add…", "X is broken", "create a spec for…"), and when the owner answers a spec's open questions. Never writes implementation code.
---

# Write or revise a spec

The project's hard rule: **no implementation code before the spec's Status is `Approved`** (WORKFLOW.md).

## Before writing
Read these files, in this order:
1. `whale-watch-docs/REQUIREMENTS.md`
2. `whale-watch-docs/OPEN_QUESTIONS.md`
3. `whale-watch-docs/DECISIONS.md`
4. the most recent spec in `specs/`, as a model for tone and depth
5. the code the request touches, so the plan names real files and functions
6. the `simple-ux` skill, if the request touches any screen. Check the plan against its rules, and raise any conflict as an open question.

## Create
1. Number: the next `NNN` after the highest file in `specs/`. File: `specs/NNN-short-slug.md`. Templates live in `whale-watch-docs/specs/templates/` (`FEATURE_SPEC.md` or `BUGFIX_SPEC.md`).
2. Branch: create `NNN-short-slug-claude` from an up-to-date `main`.
3. Fill the template:
   - **Header:** Status `Awaiting Approval`; the requirement IDs touched; the owner's request **verbatim**.
   - **1. Interpretation:** what the owner will be able to do after this ships, as bullets in plain language, plus **Out of scope**.
   - **2. Open questions:** every ambiguity, and every overlap with an `OQ-N`. Each gets a concrete **proposed assumption**, so "approved" alone can unblock the work. Leave the Owner answer column empty.
   - **3. Technical details:** routes and screens, data model (state any `DB_VERSION` change), new `Store` methods and pure helpers, edge cases (offline per NFR-1, crash safety per NFR-4, sync-ready soft deletes, iOS Safari), and a testing approach (unit, e2e, real phone).
   - **4. Task list:** ordered, each about one commit. Always end with: docs (`DECISIONS.md` D-NNN, `OPEN_QUESTIONS.md`, `REQUIREMENTS.md`, `DEV_SETUP.md`), the manual real-phone check (owner), and raise the PR.
   - **5. Approval:** ☐.
4. Bugfixes add: reproduction steps, expected vs. actual behavior, a root-cause hypothesis, and a required regression test.
5. Commit the spec alone (`Add spec NNN draft: <title> (awaiting approval)`). Then summarize it for the owner: the key decisions as short questions, ending with "reply 'approved' or answer any of these".

## Revise with the owner's answers
- Record each answer in the Owner answer column, dated (`**Owner, 2026-12-19: no.** …`). Rewrite the proposal cell so the row doesn't contradict itself (`*Original proposal:* …`). Mark unanswered rows the owner accepted as "Approved as proposed".
- Carry every answer through the whole spec: Interpretation, Out of scope, Technical details, edge cases, tests and tasks. A changed answer usually touches 4–8 places. Grep for the old wording.
- If an answer needs a design you are proposing (for example, *how* undo works), label it *Agent proposal* and say so in your reply, so the owner sees it before approving.
- Changes are invisible to the owner until they are committed. Commit each revision, or say plainly that they are saved on this computer only.
- When the owner says "approved": set Status `Approved`, tick ☑ with the date, commit, then use the `implement-spec` skill.

## Writing style
The owner is not a developer, so write for them:
- plain words, short sentences;
- real UI labels in **bold**;
- examples with real boat names, such as "Kai · 9:30 AM".

Keep code identifiers to Technical details.

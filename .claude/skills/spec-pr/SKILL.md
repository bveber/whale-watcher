---
name: spec-pr
description: Open the pull request for a finished Whale Watch Log spec, with the description WORKFLOW.md requires and the owner's real-phone test steps. Also marks a spec Done after the owner merges. Use when a spec's tasks are done and the owner wants a PR or a preview to test on their phone, or says a PR was merged.
---

# Pull request for a spec

## Open the PR
1. Check that every task in `specs/NNN-*.md` is ticked except the owner's phone check and "Raise PR", and that `npm run check` passes.
2. Push with the `github-helper` skill. It runs the `tidy` cleanup first, as a project hook requires for every push.
3. Set the spec's Status to `In Review`, tick "Raise PR", and commit and push that too (through `github-helper`).
4. Create the PR with `gh pr create --base main --title "Spec NNN: <title>" --body-file - <<'EOF' … EOF`. The body follows WORKFLOW.md §5:

```markdown
## Spec
[specs/NNN-slug.md](specs/NNN-slug.md): <one-line summary>

## Requirements
FR-x, FR-y (new: FR-z), …

## What changed
- <user-visible change, plain language>
- <…>
- Docs: D-NNN; OQ-… closed; REQUIREMENTS.md edits: <which FRs/sections>

## How it was tested
- `npm test`: N unit tests pass
- `npm run test:e2e`: N flows pass locally (Chrome, iPhone size); CI runs WebKit + Chromium
- Not yet: real-phone check (below)

## Real-phone check (owner, on the PR preview)
The preview link and QR code appear in a bot comment within about a minute.
- [ ] <the spec's "Real phone" steps, as a checklist>
```

   End the body with the attribution line the session requires.
5. Tell the owner:
   - the PR link;
   - that the preview comment with the QR code appears within about a minute;
   - that the preview keeps its own trips, separate from the live app;
   - the 3–5 things to try on the phone.

Don't merge: the owner merges.

## After the owner merges
Never commit to `main`, and don't open a PR just for this.
1. Check out `main` and run `git pull`.
2. Remember that the merged spec's Done note is owed. Make it the first commit on the **next** spec's branch:
   - in the merged spec, set Status `Done (merged in PR #N)` and tick the shipped tasks. Leave the owner's phone-check task unticked unless they confirm it;
   - commit `Mark spec NNN Done (merged in PR #N)`. It is pushed with the next spec's work, through `github-helper`.

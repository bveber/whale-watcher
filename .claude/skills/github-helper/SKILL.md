---
name: github-helper
description: Commit and/or push Whale Watch Log work the project's way. Branch check, staging only the intended files, commit messages that cite the spec and FR IDs, and the mandatory `tidy` cleanup before every push. Use when the owner says commit, push, "commit and push", "save my work to GitHub" or `/github-helper`.
---

# GitHub helper: commit and push

The owner uses this skill for every commit and push. Its arguments tell you which to do: `commit`, `push`, or `commit and push` (the default when unclear). Opening a pull request is a separate step: use the `spec-pr` skill.

## 0. Look first

```bash
git status --short
git branch --show-current
git log --oneline -5
git rev-parse --abbrev-ref @{u} 2>/dev/null || echo "(no upstream yet)"
```

- **On `main`?** Don't commit there. Feature work belongs on the spec's branch (`NNN-short-slug`; Claude's branches end in `-claude`, e.g. `005-review-trips-claude`). Ask which branch to use, or create one from the spec number.
- **Changes you didn't make** (for example `.gitignore` or `archive/` edits the owner left in the working tree): don't stage them. Mention them and ask, unless the owner said to include them.

## 1. Commit

1. Stage files **by name** (`git add path/one path/two`). Never `git add -A` or `git add .`.
2. Never commit secrets, `.env`, `.claude/settings.local.json`, `node_modules/`, `test-results/` or `playwright-report/`. Warn the owner if they ask for one of these.
3. Before committing code, run `npm test` (seconds). Run `npm run check` when screens or flows changed. Don't commit failing code unless the owner asks, and then say so in the message.
4. Message, matching the repo history:
   - a summary line in the imperative, under ~72 characters, saying what changed for the user or the code (`Review screens: trip list by year, …`);
   - a body when the change is more than trivial: why, and which spec, FR, Q or D IDs it implements (`(spec 005)`, `FR-19`);
   - the attribution trailer the session requires.
   Pass multi-line messages on stdin: `git commit -F - <<'EOF' … EOF`.
5. One logical change per commit. A spec's task list maps to roughly one commit per task.

## 2. Push: cleanup first

**Every push is preceded by the `tidy` skill.** It reviews the commits being pushed:
- it reduces complexity;
- it fixes formatting;
- it trims excessive code comments;
- it checks that the markdown docs are current.

It commits its fixes as `Tidy: …` and records the reviewed HEAD. A project hook (`.claude/settings.json` → `.claude/hooks/require-tidy-before-push.mjs`) blocks any push whose HEAD hasn't been tidied. So:

1. Invoke the `tidy` skill and let it finish, including its own commit and the marker.
2. Push:
   - first push of a branch: `git push -u origin <branch>`;
   - after that: `git push`.
3. If the hook still blocks, HEAD moved after the tidy (for example, a new commit). Run `tidy` again. Never write the marker yourself to skip the review.

Rules:
- Never force-push `main`. Force-push a feature branch only if the owner explicitly asks, and use `--force-with-lease`.
- Never merge pull requests. The owner merges.
- The hook only sees pushes that Claude runs. A push the owner types in a terminal isn't tidied unless they ask for it first.

## 3. Report

Tell the owner, in a few lines:
- what was committed (short hashes and summaries);
- what the tidy pass changed;
- where the branch went.

If a PR is open for the branch, mention that CI runs the tests in WebKit and Chromium, and that the PR preview updates within about a minute (DEV_SETUP §3.5). If no PR exists yet, offer the `spec-pr` skill.

# Spec-Driven Development Workflow

This project uses a plan-approve-implement loop. The AI coding agent never writes implementation code before the human owner approves a spec.

## Roles

- **Owner (human):** defines features and bugfixes in plain language, approves specs, reviews PRs.
- **Agent (AI coding tool):** interprets requests, writes specs, implements approved specs, raises PRs.

## The loop

```
Owner request
    │
    ▼
1. INTERPRET   Agent writes its interpretation of the task
    │
    ▼
2. PLAN        Agent adds technical details + task list  →  one spec file in specs/
    │
    ▼
3. APPROVE     Owner approves, or comments; agent revises spec until approved
    │
    ▼
4. IMPLEMENT   Agent implements exactly the approved task list, on a branch
    │
    ▼
5. PR          Agent raises a PR referencing the spec and requirement IDs
    │
    ▼
6. REVIEW      Owner accepts, or suggests changes; agent addresses them on the same PR
```

## Step details

### 1–2. Spec creation
For each request, the agent creates one file in `specs/`, named:

```
specs/NNN-short-slug.md        (e.g., specs/003-behavior-grid.md)
```

using the appropriate template (`specs/templates/FEATURE_SPEC.md` or `BUGFIX_SPEC.md`). NNN is the next sequential number. The spec must contain, in order:

1. **Interpretation** — the agent's restatement of what the owner asked for, in its own words, including scope boundaries (what it will NOT do).
2. **Requirements touched** — FR/NFR IDs implemented or modified.
3. **Open questions / assumptions** — anything ambiguous, anything overlapping `OPEN_QUESTIONS.md`, and the assumption the agent proposes if the owner doesn't answer.
4. **Technical details** — architecture, data model changes, UI structure, edge cases, test approach.
5. **Task list** — ordered, checkable tasks small enough that each maps to roughly one commit.

### 3. Approval
- The owner replies with "approved" or with comments.
- The agent updates the spec in place until it receives approval.
- **Hard rule:** no implementation code before the spec's status is `Approved`. Status is tracked in the spec's header.

### 4. Implementation
- Work happens on a branch named `NNN-short-slug` matching the spec.
- The agent checks off tasks in the spec as it completes them.
- If the agent discovers mid-implementation that the plan is wrong, it stops, updates the spec, and re-requests approval for the changed part — it does not silently deviate.

### 5. PR
The PR description must include:
- Link/path to the spec
- Requirement IDs (FR/NFR) addressed
- Summary of changes
- Any `REQUIREMENTS.md` edits (required whenever behavior changes)
- How it was tested

### 6. Review
- Owner accepts → merge, spec status becomes `Done`.
- Owner suggests changes → agent addresses them on the same branch/PR, updating the spec if scope changed.

## Bugfix variant
Bugfixes follow the same loop with the bugfix template, which adds: reproduction steps, expected vs. actual behavior, root-cause hypothesis, and a regression-test requirement.

## Spec statuses
`Draft` → `Awaiting Approval` → `Approved` → `In Progress` → `In Review` → `Done` (or `Abandoned`)

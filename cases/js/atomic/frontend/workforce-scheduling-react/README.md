# Workforce Scheduling

## Goal

Build a workforce planner with shift scheduling, availability validation, approvals, shift swaps, and calculated timesheets.

## Starter

`react-js` — Vite + React — implement in `src/App.jsx`.

## Packages

_None beyond the starter._

```bash
pnpm case:dry-run frontend-workforce-scheduling-react
```

## How we check

- Recipes in `task.yaml` under checks:
- Hidden automated tests in `tests/` (injected only at check time)
- `solution/` is dry-run only (never shown to the agent)

**Test assertion correction:** In the “creates and approves a valid shift swap” test, the expected Ava Brooks total is `7.00 hrs`, not `11.00 hrs` (the swapped shift is 7 paid hours after the break).

### Validation

<badge color="warning">Not run</badge>

The repository itself is not mounted in this session, so I could not inspect nearby passing cases or execute the commands. After adding the files, run:

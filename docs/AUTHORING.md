# Authoring a case

One folder = one exam. Keep it simple.

## Checklist

1. **Folder** under `cases/{ecosystem}/tasks/…/{slug}/`
   - Frontend: `tasks/frontend/{react|next}/{topic}/{slug}/`
   - Backend: `tasks/backend/{node|nest}/{topic}/{slug}/`
   - Other: `tasks/{category}/{slug}/`
2. **`task.yaml`** — id, title, `starter`, `checks`
3. **`prompt.md`** — what the agent reads
4. **`seed/`** (optional) — starting tree overlay (bugs, partial impl, scenario files)
5. **`tests/`** (optional) — hidden automated tests injected only at check time
6. **`solution/`** — known-good files so `pnpm case:dry-run` proves checks work

## `task.yaml` skeleton

```yaml
id: frontend-my-widget-react
title: "My Widget"
ecosystem: js
starter: react-js          # react-js | next-js | node | nest-js | ts-lib
family: frontend
difficulty: easy
category: frontend
tags: [vanilla]
timeoutSec: 300
promptFile: prompt.md
checks:
  - build: true
  - contains:
      file: src/App.jsx
      text: 'data-testid="my-widget"'
  - ui:
      entry: src/App.jsx
      steps:
        - expect: { testId: my-widget }
        - click: { role: button, name: "/save/i" }
        - find: { testId: my-widget-status }
        - visible: { testId: my-widget-status }
```

Use `test:` plus a hidden file only when `ui:` cannot express the behavior. See [CHECKS.md](./CHECKS.md#6-ui-actions-and-assertions).

## Starters

| `starter` | Blank project |
|---|---|
| `react-js` | Vite + React |
| `next-js` | Next.js App Router |
| `node` | Node HTTP / Express-style |
| `nest-js` | NestJS |
| `ts-lib` | TypeScript library |

Use **separate folders** for React vs Next under `frontend/react/` and `frontend/next/` — do not put multiple starters in one `task.yaml`. Same for Node vs Nest under `backend/node/` and `backend/nest/`.

Frontend topics: `a11y`, `data`, `ecosystem`, `forms`, `hooks`, `patterns`, `routing`, `state`, `widgets`.  
Backend topics: `auth`, `core`, `data`, `graphql`, `http`, `ops`, `queue`, `realtime`, `security`, `streams`.

```bash
pnpm case:new --category=frontend --starter=react-js --topic=forms --slug=login-form --yes
# → cases/js/tasks/frontend/react/forms/login-form/

pnpm case:new --category=backend --starter=node --topic=http --slug=health-check --yes
# → cases/js/tasks/backend/node/http/health-check/
```

## Workspace layers

```text
starter  →  seed/  →  (agent | solution/)  →  tests/
```

| Folder | Agent sees content? | When it lands |
|---|---|---|
| `seed/` | Yes (as the starting tree) | Always, before agent / before solution |
| `solution/` | Never | Dry-run only |
| `tests/` | Never | Check time only |

`seed/` is a **delta** over the shared starter — put only the broken/partial/scenario files there. Do not copy an entire starter into `seed/`. Optional `seed.patch` works the same way as `solution.patch`.

## Dry-run vs agent

| Mode | Command | Who edits? | Pass/fail |
|---|---|---|---|
| Dry-run | `pnpm case:dry-run <id>` | Apply `seed/` then `solution/` | Same `checks:` |
| Agent | `pnpm bench <id>` | Apply `seed/`, then Mitii | Same `checks:` |

Checks never diff against `solution/`. Agents never see case-local `tests/` or `solution/` while coding. `workspace_changed` is measured against the post-`seed/` tree.

## Commands

```bash
pnpm case:new --category=frontend --slug=my-widget-react --starter=react-js --yes
pnpm case:validate
pnpm case:dry-run frontend-my-widget-react
```

## Rules of precision

- Check what the prompt contracts (`data-testid`, behavior, HTTP shapes).
- Do not check solution wording or dummy copy.
- Prefer behavioral `ui:`, `browser:`, `http:`, and `database:` over brittle source-only checks when possible.
- Use `wait` or `find` when the UI updates after click, submit, or validation.
- Add `accessibility:`, `layout:`, `ast:`, `visual:`, or `security:` only when the prompt requires that quality. See [CHECKS.md](./CHECKS.md#7-ways-to-test).
- Keep `seed/` ≠ `solution/` when both exist so dry-run `workspace_changed` stays meaningful.

## Adding a new check type

See [CHECKS.md](./CHECKS.md).

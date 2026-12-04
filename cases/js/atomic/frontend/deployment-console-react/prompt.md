# Deployment Console

Build a deployment management console in `src/App.jsx` using the existing React starter. The interface must support environment selection, deployment rollout, health monitoring, release approvals, live status updates, guarded rollback, and deployment history.

## Environment selection

- Provide Development, Staging, and Production environments.
- Use a selectable control with `data-testid="environment-select"`.
- Changing environments must update the selected deployment, release approvals, health checks, and deployment history.
- Each environment must have deployment data.

## Deployment overview and rollout

- Show the selected deployment's ID, application/version, status, and rollout percentage.
- Use `data-testid="deployment-overview"` and `data-testid="rollout-progress"`.
- Provide a rollout action with `data-testid="start-rollout-button"`.
- A rollout must not start until the required release approvals are complete.
- Starting a rollout must update its status and progress.
- Provide `data-testid="advance-rollout-button"` to advance a rollout deterministically for manual testing.
- A completed rollout must show 100% progress and a healthy status.
- Prevent starting a second rollout while one is already active.

## Health checks

- Render individual health checks with their names and statuses.
- Use `data-testid="health-checks"` for the section and `data-testid="health-check-item"` for each check.
- Represent pending, passed, and failed states distinctly.
- Update health-check results as rollout progress changes.
- A rollout must not be marked healthy if any required health check has failed.

## Release approvals

- Display approval requirements and individual approver decisions.
- Use `data-testid="release-approvals"` and `data-testid="approval-item"`.
- Provide an approval action for pending approvers using `data-testid="approve-release-button"`.
- Record each approval and prevent duplicate approvals.
- Keep rollout disabled until the required approvals are complete.

## Live status updates

- Provide a live-update toggle with `data-testid="live-updates-toggle"`.
- When enabled during an active rollout, deployment progress and health-check statuses must update automatically at a consistent interval.
- When disabled, automatic updates must stop.
- Clean up timers when updates are disabled or the component unmounts.
- Manual rollout advancement must remain available independently of live updates.

## Guarded rollback

- Provide a rollback section with `data-testid="rollback-panel"`.
- Require a non-empty rollback reason of at least 10 characters.
- For Production, additionally require the exact selected deployment ID to be entered as confirmation.
- Use `data-testid="rollback-reason"`, `data-testid="rollback-confirmation"`, and `data-testid="rollback-button"`.
- Keep rollback disabled until all applicable requirements are satisfied.
- A successful rollback must update deployment status and add an entry to deployment history.
- Do not allow rollback while a rollout is actively progressing.

## Deployment history

- Show deployment history for the selected environment.
- Use `data-testid="deployment-history"` and `data-testid="history-item"`.
- Each entry must include a deployment ID, version, environment, status, and timestamp or relative time.
- New rollout completions and successful rollbacks must be reflected in history.

## Required test IDs

Use all of the following IDs exactly:

- `deployment-console`
- `environment-select`
- `deployment-overview`
- `rollout-progress`
- `start-rollout-button`
- `advance-rollout-button`
- `health-checks`
- `health-check-item`
- `release-approvals`
- `approval-item`
- `approve-release-button`
- `live-updates-toggle`
- `rollback-panel`
- `rollback-reason`
- `rollback-confirmation`
- `rollback-button`
- `deployment-history`
- `history-item`

## Implementation constraints

- Implement the UI and its behavior in `src/App.jsx`.
- Use React state and effects for state transitions and live updates.
- Keep styling in the component; do not add a separate CSS file.
- Use deterministic initial data and avoid external APIs.
- Ensure controls have accessible labels and semantic HTML.

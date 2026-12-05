# Workforce Scheduling

Build a workforce planner in `src/App.jsx` using the provided React starter.

## 1. Shift management

- Display shifts with employee, date, start time, end time, break duration, and status.
- Allow creation of a shift by selecting an employee, date, start time, end time, and break duration.
- Validate that the end time is later than the start time.
- Calculate shift duration after subtracting the break.
- Support Pending, Approved, and Rejected shift statuses.
- Use `data-testid="shift-list"` and `data-testid="shift-form"`.

## 2. Overlap validation

- A single employee cannot have overlapping shifts on the same date.
- Treat shifts as overlapping when their time intervals intersect.
- Adjacent shifts are allowed (for example, 09:00–13:00 and 13:00–17:00).
- Ignore Rejected shifts when checking conflicts.
- Do not create a shift when a conflict exists.
- Show a clear validation message.

## 3. Employee availability

- Provide employee availability rules for specific dates.
- Prevent shift creation and shift-swap approval when the employee is unavailable.
- Display an actionable validation message identifying the unavailable employee/date.
- Seed these rules:
  - Maya Chen is unavailable on Dec 3, 2026.
  - Liam Patel is unavailable on Dec 4, 2026.

## 4. Shift approvals

- New shifts start as Pending.
- Provide approval and rejection actions for pending shifts.
- Approved shifts count toward timesheet totals.
- Rejected shifts do not count toward timesheet totals or block overlapping shifts.
- Update the visible status after each decision.
- Use `data-testid="approval-queue"`.

## 5. Shift swaps

- Allow a user to request a swap for an existing approved shift by selecting another employee.
- A swap request starts as Pending.
- Show pending swap requests in an approval queue.
- Approving a swap assigns the shift to the target employee only if that employee is available and has no overlapping non-rejected shift.
- If approval fails, retain the original shift assignment and show an error.
- Rejecting a swap must leave the original assignment unchanged.
- Use `data-testid="swap-form"` and `data-testid="swap-queue"`.

## 6. Timesheets and work-hour summaries

- Calculate shift hours as end time minus start time minus break duration.
- Only Approved shifts count toward worked hours.
- Display per-employee totals and an overall total.
- Update summaries when shifts are approved, rejected, or swapped.
- Use `data-testid="timesheet-summary"`.

## Required test IDs

- `workforce-dashboard`
- `shift-list`
- `shift-form`
- `shift-employee`
- `shift-date`
- `shift-start`
- `shift-end`
- `shift-break`
- `create-shift`
- `approval-queue`
- `approve-shift`
- `reject-shift`
- `swap-form`
- `swap-shift`
- `swap-employee`
- `request-swap`
- `swap-queue`
- `approve-swap`
- `reject-swap`
- `timesheet-summary`

## Interaction and accessibility requirements

- Use labelled semantic inputs, selects, and buttons.
- Show clear validation feedback for invalid times, overlaps, and availability restrictions.
- Prevent duplicate or conflicting actions.
- Keep shift and approval state consistent across all sections.
- Do not use external dependencies or separate CSS files.
- Keep the implementation self-contained in `src/App.jsx`.

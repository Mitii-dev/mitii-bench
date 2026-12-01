# Calendar Scheduler

Build a functional calendar scheduling application in `src/App.jsx` using React.

## Calendar views and navigation

- Provide Month, Week, and Day views.
- Provide previous-period, next-period, and Today navigation.
- Display the active date range and visually distinguish the selected date.
- Selecting a date in Month view must navigate to that date in Day view.
- Preserve scheduled events when switching views.

## Event management

Users must be able to create, edit, and delete events.

Each event must support:

- A required title.
- Start date and time.
- End date and time.
- An IANA timezone.
- A recurrence setting: none, daily, or weekly.
- An optional recurrence end date.

Validate that the title is not empty and the end time is later than the start time. Display an accessible validation message and do not save invalid events.

## Dragging and resizing

- Events must be draggable to another date in Month view.
- Events must be draggable to another date and time in Week and Day views.
- Moving an occurrence of a recurring event must change that occurrence without moving the entire series.
- Provide an accessible resize control that extends an event by 30 minutes.
- Reject a move or resize that creates an overlap.

## Recurrence and exceptions

- Daily events repeat on every date in their recurrence range.
- Weekly events repeat on the same weekday as their original start date.
- The recurrence end date is inclusive.
- Users must be able to skip an individual occurrence without deleting the series.
- Exceptions must remain excluded after changing views or reloading the application.

## Availability and overlap validation

- Week and Day views must display hourly time slots.
- Available slots must be distinguishable from occupied slots.
- Selecting an available slot must open the event form with that date and time prefilled.
- Events must not overlap within the same calendar timezone.
- Adjacent events, where one ends exactly when another begins, are allowed.
- Editing an event must not cause it to conflict with itself.
- Overlap validation must include recurring occurrences and exceptions.

## Timezone handling

- Provide a timezone selector using IANA timezone identifiers.
- Display event times in the selected calendar timezone.
- Interpret newly entered event times in the timezone selected in the event form.
- Preserve the event's actual instant when changing the calendar display timezone.
- Account for timezone offsets when converting between local date/time values and stored instants.

## Persistence

- Persist events, recurrence rules, exceptions, and the selected calendar timezone in localStorage.
- Restore valid saved data after a reload.
- If stored data is malformed, use a valid empty calendar rather than crashing.
- Provide a reset action that clears saved data and restores the initial calendar state.

## Required test IDs

Use these exact IDs:

- `calendar-scheduler`
- `calendar-view-month`
- `calendar-view-week`
- `calendar-view-day`
- `calendar-date-<YYYY-MM-DD>`
- `calendar-event-<event-id>`
- `calendar-event-form`
- `calendar-event-title`
- `calendar-event-start`
- `calendar-event-end`
- `calendar-event-timezone`
- `calendar-event-recurrence`
- `calendar-timezone`
- `calendar-slot-<YYYY-MM-DD>-<HH>`
- `calendar-status`
- `calendar-reset`

Use a stable event ID in event test IDs. Do not use an array index as an event identifier.

## Implementation constraints

- Implement the application in `src/App.jsx`.
- Use React and browser APIs; no external calendar or date libraries.
- Keep styling in the component. Do not create a separate CSS file.
- Use semantic controls, accessible labels, and a live status region.

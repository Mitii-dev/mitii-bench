# Fleet Maintenance Scheduler

Build a Fleet Maintenance Scheduler in `src/App.jsx` using React.

## Core requirements

### 1. Fleet overview

- Display a fleet of at least five vehicles.
- Show each vehicle's registration, make/model, current odometer reading, and maintenance status.
- Display summary metrics for total vehicles, overdue maintenance items, and upcoming maintenance items.

### 2. Vehicle usage

- Allow the user to select a vehicle and record a new odometer reading.
- Reject empty, invalid, or lower-than-current readings.
- Update the selected vehicle's displayed mileage after a valid submission.
- Recalculate mileage-based maintenance status when usage changes.

### 3. Maintenance schedule

- Track at least two maintenance tasks per vehicle.
- Each task must include its maintenance interval, last service mileage, next due mileage, and next due date.
- Support both mileage-based and date-based due conditions.
- Display each task as Overdue, Due Soon, or Upcoming.
- An item is overdue when its current mileage has reached or exceeded its next due mileage, or its due date has passed.
- An item is due soon when it is not overdue and its next due mileage is within 500 km or its due date is within 14 days.
- Allow users to filter maintenance items by status.

### 4. Service history

- Provide a Log service action for each maintenance task.
- Logging a service must record the task, vehicle, service date, and odometer reading.
- Update the task's last service mileage and date.
- Recalculate its next due mileage and date using the configured intervals.
- Display recorded services in a service history section.

## Interaction and implementation requirements

- Seed deterministic sample data for vehicles, maintenance tasks, and service history.
- Use React state for interactive updates.
- Keep all application logic and styling in `src/App.jsx`.
- Use semantic HTML controls with accessible labels.
- Show validation feedback when an odometer reading is invalid.
- Ensure service logging and mileage updates immediately refresh the relevant metrics and maintenance statuses.
- Do not use external APIs or require a backend.
- Do not use `data-testid` attributes.

# Workforce Capacity Planner

Build a Workforce Capacity Planner in `src/App.jsx` using React.

The application must help a workforce manager compare staffing demand against employee availability while accounting for skills, leave, existing workload, and weekly capacity limits.

## 1. Workforce roster

Display a roster containing at least six employees. Each employee must have:

- Name and unique ID
- One or more skills
- Weekly capacity in hours
- Existing workload in hours
- Leave dates, including at least one employee with scheduled leave

Show each employee's remaining capacity. Remaining capacity must never be negative:

`remaining capacity = weekly capacity - existing workload - newly assigned hours`

## 2. Staffing demand

Display staffing requirements for multiple dates and shifts. Each demand item must include:

- Date
- Shift
- Required skill
- Required headcount
- Hours per employee
- Assigned headcount
- Remaining staffing gap

Seed the planner with at least five demand items across multiple dates and shifts.

## 3. Eligibility rules

An employee is eligible for a demand item only when all of the following are true:

- The employee has the required skill.
- The employee is not on leave on the demand date.
- The employee has enough remaining weekly capacity for the shift.
- The employee is not already assigned to another demand item in the same date and shift.

Do not count an ineligible employee as available capacity.

## 4. Assignment

Provide a manual assignment control for each demand item.

- Only eligible employees may be assigned.
- Prevent duplicate assignments to the same demand item.
- Prevent overlapping assignments on the same date and shift.
- Update assigned headcount, staffing gap, and employee remaining capacity immediately after an assignment.
- Allow an assignment to be removed, restoring the employee's capacity.

Provide an **Auto Assign** action that assigns eligible employees to open demand items.

Auto-assignment must:

- Respect every eligibility rule.
- Never exceed an employee's weekly capacity.
- Never assign an employee to overlapping shifts.
- Prefer employees with the greatest remaining capacity.
- Leave demand unfilled when no eligible employee is available.

## 5. Capacity overview

Show summary metrics for:

- Total required positions
- Total assigned positions
- Remaining staffing gap
- Employees at or above 80% of weekly capacity

Show each employee's capacity utilization as a percentage. Utilization must include existing workload and new assignments.

## 6. Filters and feedback

Provide a date filter and a skill filter for the demand list.

Display clear feedback when:

- No demand matches the selected filters.
- A demand item is fully staffed.
- A demand item has an outstanding staffing gap.
- No eligible employee can be assigned.

## 7. Data integrity

- Keep all planner state in React state.
- Recalculate capacity and staffing metrics from the current assignments.
- Do not mutate seeded data or state arrays directly.
- Keep assignments consistent when an assignment is removed.
- Use deterministic seed data so the initial state is reproducible.

## Interface requirements

Create a clear workforce planning dashboard with:

- A summary section
- A demand and assignment section
- An employee capacity section
- Readable status indicators for coverage and utilization

Use semantic HTML controls with accessible labels. Keep styling in `src/App.jsx` using inline styles. Do not add external UI libraries or separate CSS files.

Implement the application in `src/App.jsx`.

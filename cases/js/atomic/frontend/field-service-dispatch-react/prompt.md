# Field Service Dispatch Planner

Build an interactive Field Service Dispatch Planner in `src/App.jsx` using React.

The application must help dispatchers assign service jobs to technicians while respecting location, skills, availability, service windows, travel time, and workload constraints.

## Data requirements

Seed the application with:

- At least 6 technicians.
- At least 8 service jobs across multiple dates.
- Technician skills, home/base coordinates, working hours, daily job limits, and weekly hour limits.
- Job coordinates, required skills, estimated duration, priority, date, and service-window start/end times.
- At least one technician with a day off or unavailable date.
- At least one job that cannot be assigned to every technician.

Use deterministic seed data. Do not depend on an external API or live map service.

## Dispatch eligibility

A technician is eligible for a job only when all of these conditions hold:

1. The technician has every skill required by the job.
2. The technician is available on the job date.
3. The job fits inside the technician's working hours and the job's service window.
4. The assignment does not overlap another assigned job.
5. The schedule allows enough travel time between consecutive jobs.
6. The assignment does not exceed the technician's daily job limit.
7. The assignment does not exceed the technician's remaining weekly capacity.

Travel time must be derived from the distance between coordinates using a documented, deterministic estimate. Do not claim to use live traffic or real routing.

## Required interactions

- Display a dispatch dashboard with job counts, assigned jobs, unassigned jobs, and technician utilization.
- Display a job queue with priority, date, required skills, service window, duration, and assignment status.
- Display a technician roster with skills, availability, workload, and assigned jobs.
- Allow a dispatcher to select a job and assign an eligible technician.
- Show only eligible technicians in the assignment control, or clearly disable and explain ineligible choices.
- Allow assignments to be removed and reassigned.
- Prevent duplicate assignment of the same job.
- Provide an Auto Dispatch action that assigns as many jobs as possible without violating any constraint.
- Prioritize urgent jobs and jobs with tighter service windows when auto-dispatching.
- When multiple technicians are eligible, prefer a feasible technician with lower travel cost and lower workload.
- Leave a job unassigned when no technician is eligible.
- Provide a clear explanation when a job cannot be assigned.
- Filter jobs by date, priority, and assignment status.
- Update all dashboard metrics and technician workloads immediately after changes.

## Scheduling rules

- Treat service-window end times as the latest allowed job completion time.
- Include travel time when evaluating the gap between jobs.
- Evaluate travel from the technician's base for their first job of the day.
- Evaluate travel between jobs in chronological order.
- Assignments must remain valid after adding, removing, or changing an assignment.
- Auto Dispatch must not create conflicting assignments.
- The same technician may receive multiple jobs on one day only when the complete travel and service schedule is feasible.

## Interface requirements

Create a clear dispatcher-oriented interface with:

- A summary section.
- Job queue and filters.
- Technician availability and workload.
- Assignment controls.
- Auto Dispatch and reset actions.
- Visible success, warning, and validation feedback.
- Empty states when filters return no jobs.
- Responsive layout for desktop and smaller screens.

Use semantic HTML, accessible labels, and native form controls. Keep styling inside `src/App.jsx` using inline styles. Do not add CSS files.

## Implementation constraints

- Use React state for interactive behavior.
- Keep calculations deterministic and independently testable.
- Do not mutate seed data or existing state objects.
- Do not use external map, routing, or scheduling APIs.
- Implement the application in `src/App.jsx`.
- Export the component as a named `App` export.

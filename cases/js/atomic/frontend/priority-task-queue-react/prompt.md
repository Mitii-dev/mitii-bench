# Priority Task Queue UI

Build a React task queue interface in `src/App.jsx` that schedules asynchronous jobs according to priority and enforces a configurable concurrency limit.

## Core behavior

### Task creation

- Provide an input for a task name and a priority selector.
- Support three priorities: High, Normal, and Low.
- Add tasks to the queue with a unique ID.
- Reject empty or whitespace-only task names.
- Newly added tasks must initially have the `Queued` status.

### Priority scheduling

- Start higher-priority queued tasks before lower-priority tasks.
- Use FIFO ordering for tasks with equal priority.
- A task already running must not be preempted when a higher-priority task is added.
- Start queued tasks whenever execution capacity becomes available.

### Concurrency

- Provide a configurable concurrency limit from 1 to 5.
- Never run more tasks simultaneously than the configured limit.
- Decreasing the limit must not cancel running tasks. It must prevent additional tasks from starting until the active count is below the limit.
- Increasing the limit must allow additional queued tasks to start.

### Pause and resume

- Provide separate pause and resume controls.
- Pausing prevents queued tasks from starting.
- Tasks already running continue to completion.
- Resuming allows queued tasks to start according to priority.

### Cancellation

- Allow queued and running tasks to be cancelled.
- A cancelled task must never transition to Completed.
- Cancelling a running task must stop its pending completion.
- Completed and already-cancelled tasks cannot be cancelled again.

### Execution

- Simulate asynchronous task execution with a duration of 1,200 milliseconds per task.
- When a task finishes, mark it `Completed` and schedule the next eligible task.
- Keep task state updates consistent when tasks are added, cancelled, paused, resumed, or when concurrency changes.

## UI requirements

Display:

- Total task count.
- Queued task count.
- Running task count.
- Completed task count.
- Current queue state (`Running` or `Paused`).
- Configured concurrency limit.
- A list of tasks with their names, priorities, statuses, and cancellation controls.

Use clear visual distinctions for task priorities and statuses.

## Required test IDs

- `task-queue`
- `task-name`
- `task-priority`
- `add-task`
- `concurrency-limit`
- `pause-queue`
- `resume-queue`
- `queue-status`
- `task-list`
- `task-item`
- `task-priority-label`
- `task-status`
- `cancel-task`
- `queued-count`
- `running-count`
- `completed-count`
- `total-count`

## Implementation constraints

- Implement the interface in `src/App.jsx`.
- Use React and browser APIs only; no external packages.
- Keep styling in `App.jsx`; do not create separate CSS files.
- Clean up timers when tasks are cancelled or the component unmounts.
- Avoid stale state updates and ensure that task completion and cancellation cannot conflict.

# Media Transcoding Job Console

Build a React interface for managing simulated media transcoding jobs. Users must be able to configure output presets, queue jobs, control concurrency, monitor progress, and recover from simulated failures.

## Requirements

1. Allow users to enter a media filename and select an output preset:
   - MP4 - 1080p
   - MP4 - 720p
   - WebM - 1080p
   - MP3 - Audio

2. Allow users to add jobs to a queue. Each job must have a unique ID, filename, preset, status, progress, attempt count, and retry count.

3. Provide a concurrency setting between 1 and 3. Never run more jobs simultaneously than the selected limit.

4. Provide a maximum retry setting between 0 and 2. A job configured to simulate failure must fail on its first attempt and automatically retry while retries remain. Once retries are exhausted, mark it as Failed.

5. Jobs must transition through:
   - Queued
   - Running
   - Completed
   - Failed

6. Running jobs must show progress from 0 to 100. Use a deterministic local simulation; real media encoding and backend services are not required.

7. Provide a manual Retry action for terminally failed jobs. A manually retried job must be eligible to run again.

8. Provide a Start Queue action that starts queued jobs, respecting the concurrency limit.

9. Provide a Clear Completed action that removes completed jobs without affecting queued, running, or failed jobs.

10. Display queue, running, completed, and failed counts. Update counts as jobs change state.

11. Prevent adding a job with an empty filename. Show an actionable validation message.

12. Prevent duplicate job execution and ensure timers are cleaned up when the component unmounts.

## Behavior

- New jobs begin in Queued state.
- Adding a job must not automatically start it.
- Start Queue begins processing queued jobs.
- Available concurrency slots must be filled as running jobs finish.
- A failed first attempt is automatically requeued when retries remain.
- A job that exhausts its retry allowance becomes Failed.
- Manual retry moves a failed job back to Queued.
- Clearing completed jobs must not remove other statuses.
- Changing concurrency must affect subsequent scheduling without exceeding the new limit.
- All simulation must be local and deterministic.

## Interface

Required `data-testid` values:

- `transcode-console`
- `media-name`
- `output-preset`
- `simulate-failure`
- `add-job`
- `concurrency-limit`
- `max-retries`
- `start-queue`
- `clear-completed`
- `job-list`
- `job-item`
- `job-status`
- `job-progress`
- `job-attempts`
- `retry-job`
- `queue-count`
- `running-count`
- `completed-count`
- `failed-count`

Implement the application in `src/App.jsx` using React state and browser timers. Keep styling in the component; do not add a separate CSS file.

# Cohort Retention Analysis

Build a cohort retention analysis interface in `src/App.jsx`.

## Core requirement

Implement a reusable function named `buildCohortRetention` that transforms user event data into weekly cohort retention data, then display the results in a retention matrix.

## Input data

Each event has:

- `userId`: string identifying the user
- `eventName`: either `signup` or `active`
- `timestamp`: a valid date string or timestamp
- `segment`: user segment, such as `Free`, `Pro`, or `Enterprise`

The supplied `RETENTION_EVENTS` array must contain deterministic sample events for multiple users, signup weeks, and segments.

## Cohort construction

1. A user's earliest valid `signup` event determines their cohort.
2. Cohorts are grouped by calendar week, with Monday as the start of the week. Use UTC for date calculations.
3. The segment recorded on the earliest signup event is the user's cohort segment.
4. Ignore users without a valid signup event.
5. If a user has multiple signup events, use only the earliest one.
6. A user's later signup events must not change their original cohort or segment.

## Retention calculation

1. Period 0 represents the original cohort size and must have a retention rate of 100%.
2. Each subsequent period represents one calendar week after the cohort week.
3. A user is retained in a period if they have at least one `active` event during that week.
4. Count each user at most once per period, even if they have multiple activity events.
5. Ignore activity before signup and activity outside the requested period range.
6. Retention rate is `activeUsers / cohortSize * 100`.
7. Return zero retained users and a zero retention rate for periods with no activity.
8. Support a configurable period count. Default to five periods.
9. Do not mutate the input event array.

## Required function contract

Export:

`buildCohortRetention(events, periodCount = 5)`

Return an object with:

- `segments`: sorted unique segment names from valid signup records.
- `periods`: an array of period indexes from `0` to `periodCount - 1`.
- `cohorts`: an array of cohort records sorted by cohort week, then segment.

Each cohort record must contain:

- `key`: unique cohort-and-segment identifier
- `cohortStart`: UTC Monday date in `YYYY-MM-DD` format
- `segment`: cohort segment
- `cohortSize`: number of distinct users in the cohort
- `retention`: an array with one entry per requested period

Each retention entry must contain:

- `period`: zero-based period index
- `activeUsers`: distinct retained users
- `retentionRate`: percentage from 0 to 100

Invalid input must not crash the function. Return empty collections for non-array events or invalid period counts. Ignore malformed events and invalid dates.

## Interface requirements

Build a readable retention analysis interface containing:

- A title identifying the Cohort Retention Analysis.
- A segment filter with an `All segments` option.
- A cohort count summary.
- A total user count summary for the currently selected segment filter.
- A retention matrix with cohort week, segment, cohort size, and period columns.
- Retention percentages displayed in each matrix cell.
- A visual cell treatment that makes higher and lower retention rates distinguishable.
- An empty state when the selected segment has no cohorts.

Changing the segment filter must update the visible cohorts and both summary counts.

Use the supplied local event data. Do not add API calls, persistence, authentication, or unrelated dashboard functionality.

## Required test IDs

- `cohort-retention-analysis`
- `cohort-retention-table`
- `segment-filter`
- `cohort-count`
- `total-users`
- `cohort-row-<cohort-key>`
- `retention-cell-<cohort-key>-<period-index>`

Implement the interface and exported function in `src/App.jsx`.

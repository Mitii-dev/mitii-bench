# Cron Schedule Timezone Preview

Build a React component that previews cron schedule executions in a selected IANA timezone, including daylight-saving transitions and calendar dates that do not exist.

Implement the feature in `src/App.jsx`.

## Cron expression support

Support five-field numeric cron expressions:

`minute hour day-of-month month day-of-week`

Support:

- Wildcards (`*`)
- Comma-separated values (`1,5,10`)
- Ranges (`1-5`)
- Steps (`*/15`, `1-10/2`)
- Numeric values within each field's valid range:
  - Minute: 0–59
  - Hour: 0–23
  - Day of month: 1–31
  - Month: 1–12
  - Day of week: 0–7, where 0 and 7 both mean Sunday

When both day-of-month and day-of-week are restricted, use standard cron OR semantics. When only one is restricted, use that field.

Reject malformed expressions, invalid ranges, invalid steps, and unsupported field syntax with a readable error.

## Timezone preview

- Accept an IANA timezone identifier, such as `America/New_York`, `Europe/London`, or `Asia/Kolkata`.
- Validate the timezone identifier.
- Accept a starting calendar date.
- Display the next 10 scheduled executions, searching up to 370 calendar days.
- Show each execution's local date and time, timezone abbreviation, and corresponding UTC timestamp.
- Sort executions chronologically by their actual UTC instant.

## Daylight-saving behavior

- During a spring-forward transition, a scheduled local time that does not exist must not be converted into a fabricated execution. Display it as a skipped occurrence with an explanation.
- During a fall-back transition, if a local time occurs twice, display both corresponding UTC executions.
- Use the selected timezone's actual transition rules, not a hardcoded list of DST dates.

## Skipped calendar dates

- Identify selected day-of-month values that do not exist in a month, such as day 31 in February.
- Display these as skipped calendar dates, separately from DST-skipped local times.
- Do not fabricate executions for nonexistent calendar dates.

## Interface and validation

- Provide inputs for the cron expression, timezone, and starting date.
- Provide a Preview button.
- Show validation errors without crashing.
- Show an empty state when no execution is found within the search window.
- Keep the preview separate from the input configuration.

## Required test IDs

Use these exact `data-testid` values:

- `cron-preview`
- `cron-expression`
- `cron-timezone`
- `cron-start-date`
- `preview-schedule`
- `cron-error`
- `execution-list`
- `execution-row`
- `execution-local-time`
- `execution-utc-time`
- `execution-zone-label`
- `skipped-list`
- `skipped-row`
- `calendar-skipped-list`
- `calendar-skipped-row`
- `preview-empty`

## Constraints

- Implement the feature in `src/App.jsx`.
- Use browser-native JavaScript APIs, including `Intl.DateTimeFormat`, for timezone calculations.
- Do not use external cron or date libraries.
- Do not assume the browser's local timezone is the selected timezone.
- Keep all preview behavior deterministic from the supplied inputs.

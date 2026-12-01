# Data Sync Platform

Build a multi-tenant data synchronization console in `src/App.jsx`. The console must let users configure connectors, manage field mappings and source-of-truth rules, inspect schema drift, operate synchronization jobs, and review execution history.

This is a frontend application using deterministic local sample data. Do not require real external services or credentials.

## Functional requirements

### 1. Tenant isolation

- Provide at least two selectable tenants.
- Connector configuration, mappings, schema drift, jobs, checkpoints, dead-letter entries, and run history must be scoped to the selected tenant.
- Changing tenants must display that tenant's own state.
- Actions performed for one tenant must not modify another tenant's state.

### 2. Connector configuration

- Display at least two connectors with a name, connection status, and endpoint.
- Allow the endpoint to be edited and saved independently for each connector.
- Allow a connector to be enabled or disabled.
- Show a visible saved or validation state.

### 3. Field mapping

- Display source-to-target field mappings.
- Allow the target field to be changed.
- Persist mapping changes for the selected tenant.
- Do not allow an empty target mapping to be saved.

### 4. Schema drift

- Display detected schema differences, including the affected connector, field, and drift type.
- Allow each drift item to be acknowledged or resolved.
- Update its visible state after the action.
- Keep schema drift state tenant-specific.

### 5. Source-of-truth rules

- Display configurable source-of-truth rules for mapped fields.
- Allow the preferred source to be changed and saved for each field.
- Preserve the selected rule when navigating between tenants.

### 6. Scheduling and synchronization

- Allow scheduled synchronization to be enabled or disabled.
- Allow a schedule interval to be selected.
- Provide a manual synchronization action.
- A successful synchronization must create a run-history entry and advance the selected tenant's checkpoint.
- Display the run status, execution mode, timestamp, processed count, and checkpoint.

### 7. Retry and dead-letter review

- Display failed jobs with their current status and attempt count.
- Allow a failed job to be retried.
- Display dead-letter entries with their source record, failure reason, and status.
- Allow a dead-letter entry to be retried or marked as dismissed.
- Update attempt counts and statuses after actions.

### 8. Backfills

- Provide start-date and end-date inputs.
- Validate that both dates exist and the start date is not after the end date.
- Allow a backfill to be started for a valid range.
- Record the backfill as a distinct run-history entry.

### 9. Checkpoints and rollback

- Display the current checkpoint for the selected tenant.
- Allow the latest eligible synchronization run to be rolled back.
- A rollback must restore the checkpoint to the value before that run and visibly record the rollback.
- Do not allow the same run to be rolled back more than once.
- Do not allow rollback when there is no eligible run.

### 10. Run comparison

- Allow two runs belonging to the selected tenant to be selected.
- Display their processed, created, updated, and failed counts side by side.
- Display the differences between the selected runs.
- Do not include runs belonging to another tenant.

## Required interface test IDs

- `data-sync-platform`
- `tenant-selector`
- `connector-list`
- `connector-card`
- `connector-endpoint`
- `save-connector`
- `connector-enabled`
- `field-mapping`
- `save-mapping`
- `schema-drift`
- `resolve-drift`
- `source-of-truth`
- `save-source-rule`
- `schedule-enabled`
- `schedule-interval`
- `run-sync`
- `job-list`
- `retry-job`
- `dead-letter-list`
- `retry-dead-letter`
- `dismiss-dead-letter`
- `backfill-start`
- `backfill-end`
- `start-backfill`
- `checkpoint`
- `rollback-run`
- `run-history`
- `compare-run-a`
- `compare-run-b`
- `run-comparison`

Use accessible labels for all form controls and accessible names for all buttons. Display validation and action feedback using a live status region.

## Constraints

- Implement the application in `src/App.jsx`.
- Use the existing React starter and its installed dependencies.
- Keep styling in the component; do not add a separate CSS file.
- Use deterministic local data and state. No network requests or real credentials are required.

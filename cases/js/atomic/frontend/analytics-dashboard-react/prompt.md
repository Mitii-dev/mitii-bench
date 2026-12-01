# Analytics Dashboard

Build a responsive, interactive analytics dashboard in `src/App.jsx` using React.

## Dashboard widgets

- Display KPI cards for revenue, orders, visitors, and conversion rate.
- Display at least two data visualizations: a revenue chart and a traffic chart.
- Provide a widget library that allows users to add and remove dashboard widgets.
- Prevent duplicate widgets from being added.
- Allow users to rearrange widgets and change their display order.
- Provide a responsive layout that adapts to narrow and wide viewports.

## Filters

- Provide a date-range filter with start and end dates.
- Provide multi-select category and region filters.
- Filters must affect the displayed KPI values and chart data.
- Provide a way to clear or reset filters.
- Reject invalid date ranges where the start date is later than the end date.

## URL-shareable dashboard state

- Persist active filters and widget configuration in URL query parameters.
- Update the URL when dashboard state changes without performing a full page reload.
- Restore dashboard state from the URL when the page loads.
- Support sharing the URL to reproduce the same filters and widget configuration.

## Drilldowns

- Allow users to select a chart data point or KPI to open a drilldown panel.
- Display details related to the selected item.
- Provide a way to close the drilldown and return to the dashboard.
- Keep the selected filters applied while viewing drilldown details.

## Live charts

- Update dashboard data periodically using a deterministic local data source.
- Refresh chart and KPI values without resetting active filters or widget configuration.
- Provide a visible indication that live updates are enabled.
- Clean up periodic updates when the component unmounts.

## Missing-data handling

- Display a clear empty state when filters produce no matching data.
- Display a missing-data state when a widget has no available values.
- Do not display `NaN`, `Infinity`, or misleading zero values for missing data.
- Allow the dashboard to continue rendering when one widget has missing data.

## Layout import and export

- Export the current widget configuration and layout as a downloadable JSON file.
- Import a previously exported JSON layout.
- Validate imported JSON and reject malformed or unsupported layouts.
- Prevent invalid widget IDs and duplicate widgets from corrupting the dashboard.
- Display success or error feedback for import and export operations.

## Required interface

Use these test IDs:

- `analytics-dashboard`
- `dashboard-grid`
- `widget-library`
- `widget-item`
- `add-widget`
- `remove-widget`
- `move-widget-up`
- `move-widget-down`
- `date-filter`
- `start-date`
- `end-date`
- `category-filter`
- `region-filter`
- `reset-filters`
- `revenue-chart`
- `traffic-chart`
- `drilldown-panel`
- `close-drilldown`
- `live-status`
- `missing-data`
- `export-layout`
- `import-layout`
- `layout-file-input`
- `layout-status`

## Implementation constraints

- Use React and the existing starter dependencies.
- Do not require external APIs, network requests, API keys, or third-party charting services.
- Implement charts using SVG or native HTML.
- Keep the implementation in `src/App.jsx`.
- Ensure controls are keyboard accessible and have meaningful accessible labels.

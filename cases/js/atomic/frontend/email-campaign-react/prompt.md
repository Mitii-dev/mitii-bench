# Email Campaign Manager

Build a responsive email campaign management interface in `src/App.jsx`.

## Audience segmentation

- Provide selectable audience segments: All subscribers, Active customers, New subscribers, and Inactive customers.
- Display separate inclusion and exclusion rule builders.
- Support multiple rule groups and multiple conditions per group.
- Each condition must support a field, operator, and value.
- Support at least these fields: subscription status, country, purchase count, and engagement score.
- Support appropriate operators such as equals, does not equal, greater than, less than, and contains.
- Allow users to add and remove conditions and rule groups.
- Inclusion groups determine eligible recipients. Exclusion groups remove matching recipients.
- Show a live recipient estimate that updates when the segment or rules change.

## Template editor and preview

- Provide editable fields for campaign name, email subject, preheader, and email body.
- Update the email preview as the template is edited.
- Include a preview mode that displays the composed email.
- Provide a reset action that restores the initial template values.

## Scheduling and delivery

- Provide a schedule date/time input and a schedule action.
- Reject scheduling when the date/time is missing or is not in the future.
- Provide a Send now action.
- Prevent sending or scheduling when the campaign name, subject, body, or eligible recipient count is invalid.
- Show campaign delivery states: Draft, Scheduled, Sending, and Sent.
- Display validation feedback and status changes accessibly.
- Do not send real emails or make network requests. Delivery actions update local application state.

## Campaign reporting

- Show the campaign's recipient count, delivered count, open count, click count, and delivery rate.
- Before delivery, show an appropriate empty or draft report.
- After sending, show deterministic report data based on the eligible recipient count.
- Keep report values consistent with the campaign's delivery state.

## Accessibility and implementation

- Use semantic buttons, labels, headings, and form controls.
- Give interactive controls accessible names.
- Ensure rule groups and conditions can be operated using the keyboard.
- Use stable test IDs for the main interface sections:
  - `email-campaign-manager`
  - `audience-builder`
  - `inclusion-rules`
  - `exclusion-rules`
  - `recipient-estimate`
  - `template-editor`
  - `email-preview`
  - `campaign-schedule`
  - `campaign-status`
  - `campaign-report`
- Keep styling inside `src/App.jsx`; do not create separate CSS files.
- Use React state. Do not add external dependencies.
- Export `App` as both a named and default export.

# Privacy and Consent Center

Build a Privacy and Consent Center that allows users to manage their privacy preferences, request personal data exports, initiate account deletion, and track privacy-related requests.

The application must provide a complete, interactive experience using React.

## Requirements

### 1. Consent Management

- Display four consent categories:
  - Essential
  - Analytics
  - Marketing
  - Personalization
- Essential consent must always remain enabled and cannot be disabled.
- Allow users to independently enable or disable the other categories.
- Display the current consent policy version and the version associated with saved preferences.
- Provide a Save Preferences action.
- Track consent changes with timestamps and policy versions.
- Display whether preferences contain unsaved changes.
- Provide a consent history showing previous preference updates.

### 2. Data Export Requests

- Provide an action to request a copy of personal data.
- Prevent duplicate active export requests.
- Display a unique request ID, creation timestamp, and request status.
- Support the following statuses:
  - Processing
  - Ready
  - Failed
- A successful request must transition from Processing to Ready.
- Display a download action only when the request is Ready.
- Handle failed requests and allow users to submit another request after failure.

### 3. Account Deletion

- Provide an account deletion action.
- Require an explicit confirmation dialog before submitting a deletion request.
- The dialog must explain the consequences and grace period.
- Use a 30-day grace period after confirmation.
- Display the deletion request ID, scheduled deletion date, and remaining grace period.
- Allow users to cancel a pending deletion request.
- Cancellation must restore the account to its active state.
- Prevent duplicate active deletion requests.

### 4. Request Tracking

- Display export and deletion requests in a request history section.
- Each request must show its type, unique ID, creation date, and current status.
- Update the history when a request is created, completed, failed, or cancelled.
- Distinguish active, completed, failed, and cancelled requests.

## Interface Requirements

The application must include:

- A main privacy center container with `data-testid="privacy-consent-center"`.
- Consent categories with `data-testid="consent-categories"`.
- A data export action with `data-testid="export-request"`.
- An account deletion section with `data-testid="deletion-section"`.
- A request history section with `data-testid="request-history"`.
- Accessible labels for all form controls.
- Accessible buttons and confirmation dialogs.

## Behavior and Constraints

- All interactions must update the visible interface.
- Keep the consent preferences and request states consistent across sections.
- Prevent invalid state transitions and duplicate submissions.
- Clean up timers and asynchronous operations when components unmount.
- Handle empty histories and unavailable download states.
- Use deterministic local application state; no backend or external API is required.

## Implementation

Use the `react-js` starter and implement the complete application in `src/App.jsx`.

Do not create separate CSS files. Keep necessary styling within the React component.

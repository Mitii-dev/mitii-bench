
Build an accessible tabs interface.

* **Tab List** (`data-testid="tabs-list"`).
* **Tabs** (`data-testid="tab-overview"`, `data-testid="tab-activity"`, `data-testid="tab-settings"`).
* **Tab Panels** (`data-testid="panel-overview"`, `data-testid="panel-activity"`, `data-testid="panel-settings"`).
* **Behavior**:
  * Overview tab selected by default.
  * Clicking a tab selects it and displays its associated panel.
  * Only the selected tab is in the tab order.
  * Pressing `ArrowRight` or `ArrowLeft` moves between tabs.
  * Keyboard navigation wraps between the first and last tabs.
  * Pressing `Home` selects the first tab.
  * Pressing `End` selects the last tab.
  * Tabs and panels must have appropriate ARIA roles and associations.

For `base-next-js`, implement the UI in `app/page.jsx` as a client component (`"use client"`).

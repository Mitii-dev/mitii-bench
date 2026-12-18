Implement a Preference Settings component.

- **Preference List** (`data-testid="preference-list"`): Displays three individual preferences:
  - Email Notifications (`email`): Enabled initially.
  - Push Notifications (`push`): Enabled initially.
  - SMS Notifications (`sms`): Disabled initially.
- **Preference Option** (`data-testid="preference-{id}"`): A checkbox that allows users to toggle the corresponding preference between enabled and disabled.
- **Enable All Button** (`data-testid="enable-all"`): Enables all preferences.
- **Disable All Button** (`data-testid="disable-all"`): Disables all preferences.
- **Enabled Preference Count** (`data-testid="enabled-count"`): Displays the current number of enabled preferences.
- Toggling an individual preference must update its enabled state and the enabled preference count.
- Enabling all preferences must enable all three preferences and update the count to 3.
- Disabling all preferences must disable all three preferences and update the count to 0.
- Enabling or disabling all preferences must keep the individual preference states synchronized.
- The enabled preference count must always match the number of enabled preferences.

For `next-js`, implement the page in `app/page.js` as a Client Component.

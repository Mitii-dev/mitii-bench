Generate a form dynamically from the configuration provided in `src/App.jsx`.

- Render the form fields based on the configuration, including their type, label, placeholder, and required setting.
- Support select fields and render their configured options.
- The form should reflect changes to the configuration without hardcoding individual fields.
- Allow users to enter values and submit the generated form.

Use these `data-testid` attributes to identify the generated form and fields:

- `generated-form` for the form.
- `field-[name]` for each field container.
- `input-[name]` for each field control.
- `submit-button` for the submit button.

Keep the configuration in `src/App.jsx`. Do not create a separate configuration file.

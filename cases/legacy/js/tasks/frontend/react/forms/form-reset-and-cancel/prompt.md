Build a form with Name and Email fields.

* **Form** (`data-testid="reset-form"`).
* **Inputs**: Name (required), Email (required, valid email format).
* **Submit Button** (`data-testid="reset-submit"`).
* **Submit**: Show `Form submitted successfully` when both fields contain valid values.
* **Reset Button** (`data-testid="reset-button"`).
* **Errors**: Show field errors when the form is submitted or a field is blurred.
* **Reset**: Clear both fields, validation errors, and touched state.

For `react-js`, implement the UI in `src/App.jsx`.
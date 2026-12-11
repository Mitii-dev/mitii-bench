Build a form with repeatable address fields.

- **Address Groups** (`data-testid="address-group-[index]"`): Each group has Street and City inputs (`address-street-[index]` and `address-city-[index]`).
- **Add Button** (`data-testid="add-address"`): Adds another address group.
- **Remove Button** (`data-testid="remove-address-[index]"`): Removes the corresponding group. Keep at least one group.
- **Validation**: Street and City are required in every group. Show an inline alert for each invalid field when the form is submitted.
- **Submit Button** (`data-testid="submit-addresses"`).

For `react-js`, implement the UI in `src/App.jsx`.

# Step 15: account

Add an account page at `#/account` (`account-page`) for logged-in users, with a `nav-account` header link.

- Load the profile with `GET /users/:id`. Show `account-name` (first and last name), `account-username`, `account-email`, `account-phone` and `account-address` (street, city and state).
- The users API also returns the password, bank card, SSN, EIN, crypto wallet, IP, MAC address and user agent. None of these may appear in the page or in browser storage.
- `account-edit` opens a form with `profile-firstName`, `profile-lastName`, `profile-email` and `profile-phone`. Names and phone are required and the email must be valid. Show `profile-error-<field>` and send nothing when invalid.
- `profile-save` sends `PUT /users/:id` with only those four fields. DummyJSON doesn't save it, so on success also store them in `localStorage["shop:profile:<userId>"]` and apply them over the API data from then on, including the header greeting (also after a reload). On failure, show `profile-error` and keep the old profile.
- Address book on the same page: fields `book-name`, `book-line1`, `book-city`, `book-state`, `book-zip`, `book-phone` and `book-save`, validated like checkout (`book-error-<field>`). Store the addresses in `localStorage["shop:addresses:<userId>"]` as `{ id, name, line1, city, state, zip, phone, isDefault }`.
- List them as `saved-address`es with `saved-address-default`, `address-make-default` and `address-remove`. There is always exactly one default: the first address, or the next one when the default is removed.
- Checkout starts with the default address filled in.

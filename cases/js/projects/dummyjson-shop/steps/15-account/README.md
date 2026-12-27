# DummyJSON Shop 15/15: account

The agent builds an account page from `GET /users/:id`. It shows only safe fields; the users API also
returns passwords, card numbers, SSN, IP and more. Profile edits go through `PUT /users/:id` and are
kept locally (the API doesn't save them), so they also show in the header. A per-user address book with
one default address prefills checkout.

## How we check

- `build: true`
- `tests/15-account.test.jsx` (hidden, 11 tests):
  - guests go to login; profile fields from `GET /users/1`
  - after a form login, the account page and a profile save, none of the user's password, SSN, EIN, card number, IBAN, wallet, IP, MAC or user agent is in the DOM, `localStorage` or `sessionStorage`
  - editing sends only `firstName`/`lastName`/`email`/`phone`, updates the page and header, and is stored
  - edits survive a reload (page and header); invalid input sends nothing; a failed save keeps the old profile
  - address book: first address is the default, make-default keeps exactly one, removing the default promotes the next
  - addresses are validated like checkout; checkout starts with the default address
  - another user gets their own profile and an empty address book

# Form Persistence

A React form debugging task focused on category-specific localStorage persistence.

## Objective

Investigate the supplied contact execution log and identify why Electrician contacts cannot be retrieved after saving.

## Expected behavior

- Display Name, Phone, Email, and Category fields.
- Save Electrician contacts to localStorage.
- Retrieve contacts using the same storage key used during saving.
- Restore saved contact details when the application mounts again.
- Display a successful submission status.

## Diagnostic evidence

The `seed/contact-events.json` file contains a successful Carpenter submission and repeated Electrician retrieval failures.

## Validation

Run:

```bash
pnpm case:validate
pnpm case:dry-run frontend-form-persistence
```

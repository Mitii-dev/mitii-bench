# Collaborative Diagram Locking

Build a collaborative diagram editor that coordinates edits to individual
diagram elements using temporary, exclusive locks.

Implement the application in `src/App.jsx` using the existing React starter.
Do not add a backend or external dependencies.

## Collaborators

Provide an active-collaborator selector with these collaborators:

- Alice
- Bob
- Charlie

Changing the active collaborator changes who performs subsequent lock and
edit operations. It must not change or discard existing locks.

## Diagram elements

Render these initial diagram elements:

- API Gateway
- Authentication
- Database
- Notification Service

Each element must display its current label and lock status.

## Lock behavior

1. A collaborator can acquire a lock on an unlocked element.
2. A lock belongs to exactly one collaborator.
3. A lock remains valid for 30 seconds from acquisition.
4. A collaborator cannot acquire or take over an unexpired lock owned by
   someone else.
5. A collaborator who already owns a lock can renew it for another
   30 seconds.
6. The lock owner can release their lock.
7. A collaborator cannot release another collaborator's lock.
8. Expired locks must become available automatically without requiring a
   page reload or another collaborator action.
9. A new lock acquisition after expiry must succeed.

## Editing and conflicts

- Only the collaborator holding an unexpired lock may save a label change.
- Saving without a valid lock must not modify the diagram element.
- Attempting to edit an element locked by another collaborator must display
  a visible conflict warning identifying the element and lock owner.
- A collaborator must be able to dismiss the warning.
- A conflict must not overwrite the current element label or lock owner.

## Lock status

For every element, display one of:

- `Unlocked`
- `Locked by Alice`
- `Locked by Bob`
- `Locked by Charlie`

For locked elements, display the remaining lease time in seconds.
The remaining time must decrease while the lock is active.

## Accessibility and implementation

- Use semantic buttons, labels, inputs, and status messages.
- Give each element's label editor an accessible name that identifies the
  element.
- Use an alert role for conflict warnings.
- Keep all UI styling in `src/App.jsx`.
- Clean up timers when the component unmounts.
- Handle multiple elements independently: locking one element must not
  prevent another collaborator from locking a different element.

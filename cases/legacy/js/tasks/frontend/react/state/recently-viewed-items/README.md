# Recently Viewed Items

## Goal

Implement a recently viewed items list that supports adding items, preventing duplicates, maintaining a five-item limit, and removing items.

## Ecosystem

`js`

## Starter

`react-js`

## How we check

- The list starts empty and displays the correct count.
- Viewing items adds them to the list.
- Revisiting an item does not create a duplicate.
- Revisiting an item moves it to the newest position.
- The list never exceeds five items and removes the oldest item when necessary.
- Removing an item updates the list and count.

## Local verify

```bash
pnpm case:validate
pnpm case:dry-run frontend-recently-viewed-items-react
```

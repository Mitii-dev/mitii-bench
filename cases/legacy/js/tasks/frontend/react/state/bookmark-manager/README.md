# bookmark manager

# Bookmark Manager

## Goal

Implement a bookmark manager that allows users to save and remove articles while keeping track of saved items.

## Ecosystem

`js`

## Starter

`react-js`

## How we check

- The bookmark count starts at zero.
- Adding an article creates a saved bookmark.
- Adding an already saved article does not create duplicates.
- Adding another article increases the count.
- Removing a bookmark updates the saved list and count.
- A removed article can be saved again.
- The count always reflects the number of saved articles.

## Local verify

```bash
pnpm case:validate
pnpm case:dry-run frontend-bookmark-manager-react
```

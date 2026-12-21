# Bookmark Manager

## Goal

Implement a functional bookmark manager that allows users to save, organize, search, filter, favorite, edit, and delete bookmarks while keeping dashboard statistics accurate and providing stable selectors for automated UI testing.

## Ecosystem

`js`

## Starter

`react-js`

## How we check

- The dashboard displays the correct total bookmark, favorite, and unique tag counts.
- Adding a bookmark creates a saved item and updates dashboard counts.
- Required fields and HTTP/HTTPS URLs are validated.
- Adding a bookmark with a normalized duplicate URL is prevented, including during editing.
- Editing a bookmark updates its details without creating a duplicate.
- Canceling an edit preserves the original bookmark.
- Deleting a bookmark requires confirmation and removes it from the rendered list.
- A deleted bookmark can be verified as absent using `expectNot`.
- Canceling deletion preserves the bookmark.
- Favoriting and unfavoriting bookmarks updates favorite counts and status.
- Search supports case-insensitive partial matching by title, URL, and description.
- Search clearing restores the unfiltered results.
- Tag filters display only matching bookmarks.
- Favorites filtering displays only favorited bookmarks.
- Sorting supports newest, oldest, and title A–Z.
- Search, filters, and sorting work together correctly.
- Empty states appear when no bookmarks match.
- Bookmark-specific `data-testid` attributes use normalized bookmark names.
- Normalization converts names to lowercase, replaces sequences of non-alphanumeric characters with a single hyphen, and trims leading and trailing hyphens.
- Test IDs remain consistent across rendering, editing, filtering, sorting, and deletion.
- The predefined dataset in `../src/bookmark.js` is used as the source of truth.
- Meaningful UI elements, actions, and validation states expose stable `data-testid` attributes.

## Local verify

```bash
pnpm case:validate
pnpm case:dry-run frontend-bookmark-manager-react
```

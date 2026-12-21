# Bookmark Manager

Build a functional Bookmark Manager with React and JavaScript.

## Required Features & Test IDs

- **Dashboard** (`data-testid="dashboard"`):
  - Total Bookmark Count (`bookmark-count`)
  - Favorite Count (`favorite-count`)
  - Unique Tag Count (`tag-count`)

- **Bookmark Form** (`data-testid="bookmark-form"`):
  - Title Input (`bookmark-title`)
  - URL Input (`bookmark-url`)
  - Description Input (`bookmark-description`)
  - Tags Input (`bookmark-tags`)
  - Save Button (`save-bookmark`)
  - Cancel Edit Button (`cancel-edit`)
  - Form Mode Indicator (`form-mode`)

- **Validation**:
  - Title Error (`title-error`)
  - URL Error (`url-error`)
  - Duplicate URL Error (`duplicate-url-error`)
  - General Validation Message (`validation-message`)

- **Search**:
  - Search Input (`bookmark-search`)
  - Search Clear Button (`clear-search`)
  - Search Results Count (`search-results-count`)

- **Tags**:
  - Tag Filter Container (`tag-filter`)
  - All Tags Filter (`filter-tag-all`)
  - Individual Tag Filters (`filter-tag-{normalized-tag}`)
  - Bookmark Tag Item (`bookmark-tag-{normalized-tag}`)

- **Favorites**:
  - Favorites Filter (`favorites-filter`)
  - Individual Favorite Button (`favorite-{bookmark-id}`)
  - Favorite Status (`favorite-status-{bookmark-id}`)

- **Sorting**:
  - Sorting Control (`bookmark-sort`)
  - Newest Option (`sort-newest`)
  - Oldest Option (`sort-oldest`)
  - Title A-Z Option (`sort-title`)

- **Bookmark List**:
  - List Container (`bookmark-list`)
  - Individual Bookmark (`bookmark-{bookmark-id}`)
  - Bookmark Title (`bookmark-title-{bookmark-id}`)
  - Bookmark URL (`bookmark-url-{bookmark-id}`)
  - Bookmark Description (`bookmark-description-{bookmark-id}`)
  - Bookmark Created Date (`bookmark-date-{bookmark-id}`)
  - Bookmark Edit Button (`edit-{bookmark-id}`)
  - Bookmark Delete Button (`delete-{bookmark-id}`)
  - Empty State (`empty-state`)

- **Edit Bookmark**:
  - Edit Form (`edit-bookmark-form`)
  - Editing Bookmark ID (`editing-bookmark-id`)
  - Update Button (`update-bookmark`)
  - Cancel Edit Button (`cancel-edit`)

- **Delete Bookmark**:
  - Delete Confirmation Dialog (`delete-confirmation`)
  - Confirm Delete Button (`confirm-delete`)
  - Cancel Delete Button (`cancel-delete`)

## Behavior

- Support adding, editing, deleting, searching, tagging, favoriting, and sorting bookmarks.
- Update dashboard counts dynamically after bookmark operations.
- Validate required fields and HTTP/HTTPS URLs.
- Prevent duplicate bookmarks using normalized URLs, including during editing.
- Search by title, URL, or description using case-insensitive partial matching.
- Allow filtering by tags and favorites.
- Display `No bookmarks found` when no results match.
- Ensure all filters, sorting, and search work together.
- Use stable bookmark IDs and normalized tag IDs.
- Provide accessible labels and appropriate button types.
- Every meaningful UI element, action, and validation state must have a stable `data-testid`.

## Bookmark Test ID Normalization

- All bookmark-specific `data-testid` attributes must use the bookmark name instead of its internal ID.
- Convert bookmark names to lowercase.
- Replace each sequence of non-alphanumeric characters with a single hyphen (`-`).
- Trim leading and trailing hyphens.
- Example: `React Documentation` → `react-documentation`.

Use the following test ID patterns:

- Bookmark Container: `bookmark-{normalized-name}`
- Edit Button: `edit-bookmark-{normalized-name}`
- Delete Button: `delete-bookmark-{normalized-name}`
- Favorite Button: `favorite-bookmark-{normalized-name}`
- Favorite Status: `favorite-status-{normalized-name}`
- Bookmark Title: `bookmark-title-{normalized-name}`
- Bookmark URL: `bookmark-url-{normalized-name}`
- Bookmark Description: `bookmark-description-{normalized-name}`

Ensure these test IDs remain consistent across rendering, editing, filtering, and sorting.

## Dataset

- Use the predefined dataset in `../src/bookmark.js` as the source of truth.

For `base-react-js`, implement the UI in `src/App.jsx` using React functional components and hooks. Export the main component as `export function App()` so the Mitii browser harness can mount it. Use JavaScript and minimal CSS. Prioritize functionality, accessibility, and testability.

Implement a recent search history feature.

- **Search Input** (`data-testid="search-input"`): Allows users to enter a search term.
- **Add Search Button** (`data-testid="add-search"`): Adds the entered search term to the recent search history.
- **Recent Search History** (`data-testid="search-history"`): Displays the list of previously added search terms.
- **History Entry** (`data-testid="recent-search-{query}"`): Represents an individual search entry, using a lowercase query identifier with spaces replaced by hyphens.
- **Remove Search Button** (`data-testid="remove-search-{query}"`): Removes the corresponding search entry from the history.
- **Clear History Button** (`data-testid="clear-history"`): Removes all entries from the search history.
- Adding the same search term consecutively must not create a duplicate entry.
- Adding a different search term must create a new history entry.
- Removing an individual entry must leave the other entries unchanged.
- Clearing history must remove all search entries.

For `next-js`, implement the page in `app/page.jsx` as a Client Component.

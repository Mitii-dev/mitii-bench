# Search with Autocomplete and Recent Search History

Build a search interface with autocomplete and recent search history.

## Required UI

- **Search Input** (`data-testid="search-input"`).
- **Search Button** (`data-testid="add-search"`).
- **Search Results Container** (`data-testid="search-results"`).
- **Recent Search History** (`data-testid="search-history"`).

## Autocomplete Suggestions

- Dynamically suggest resource names from a predefined local dataset while typing.
- Match suggestions against resource names only, using case-insensitive partial matching.
- Display only resource names in the suggestion list.
- Show a maximum of 8 suggestions.
- Selecting a suggestion executes a search using its name.
- Support Arrow Up, Arrow Down, Enter, and Esc keyboard interactions.

## Search Results

- Search across resource names, categories, descriptions, and keywords.
- Support case-insensitive partial matching.
- Highlight matching text in result names and descriptions.
- Display result count and a no-results state.
- Include category filtering and sorting by relevance or name.
- Always render the search results container, even before searching or when no results are found.
- After submitting a query, hide the autocomplete suggestions.
- When results exist, render the result count and matching results inside the search results container.
- When no results exist, render the exact text `No results found` inside the search results container.
- Search results must update whenever a new query is submitted.

### Search Result Test IDs

- Each search result item must use `data-testid="search-result-{normalized-resource-name}"`.
- Normalize the resource name by converting it to lowercase and replacing spaces with hyphens. Preserve other characters.
- Examples:
  - `React Router` → `search-result-react-router`
  - `Next.js` → `search-result-next.js`
  - `Tailwind CSS` → `search-result-tailwind-css`

## Recent Search History

- Maintain a list of the latest 5 unique search queries.
- Store each query with its timestamp in `localStorage`.
- Display newest searches first.
- Repeated searches update the timestamp and move the entry to the top without creating duplicates.
- Display timestamps as `Today, 5:59 PM`, `Yesterday, 5:59 PM`, or `Dec 17, 5:59 PM`, depending on the date.
- Clicking a history list entry reruns that search.
- Each history entry uses `data-testid="recent-search-{normalized-query}"`.
- Each entry has an individual Remove button (`data-testid="remove-search-{normalized-query}"`) that removes the individual history.
- Provide a Clear History button (`data-testid="clear-history"`).

## Query Normalization

- Convert the query to lowercase.
- Replace consecutive whitespace with a single hyphen.
- Replace every dot with a hyphen.
- Use the normalized query for history entry and Remove button test IDs.

## Dataset

- Use the predefined dataset in `../src/dataset.js` as the source of truth for search results.
- Do not hardcode search result items in the implementation.
- Search must operate on the provided dataset and display matching entries dynamically.

## Search Validation

- Searching for a resource that exists in the predefined dataset must display matching search results.
- Searching for a known resource by its exact name must return at least one result.
- Searching using a partial name or matching category, description, or keyword must display relevant results when matches exist.
- Searching for a term that does not exist in the dataset must display a no-results message.
- Ensure search results update correctly whenever a new query is submitted.

## Implementation

For `base-react-js`, implement the UI in `src/App.jsx`.

Use named export, React functional components and hooks with minimal CSS. Prioritize functionality, state management, and testability over visual styling.

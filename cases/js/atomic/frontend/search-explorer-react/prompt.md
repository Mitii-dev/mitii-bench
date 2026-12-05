# Search Explorer

Build a global and federated Search Explorer in `src/App.jsx`.

The experience must search across multiple content sources and present
results in a single interface. Use deterministic local mock data; no
backend or external API is required.

## Search and autocomplete

- Provide a global search input and an explicit search action.
- Search across result titles, descriptions, content, tags, and metadata.
- Show autocomplete suggestions while the input is focused and contains
  text. Suggestions must be selectable with the mouse or keyboard.
- Support ArrowDown and ArrowUp to move through suggestions, Enter to
  select or execute the active suggestion, and Escape to close the
  suggestion list.
- Debounce autocomplete by approximately 200–300 ms. Clean up pending
  timers when the input changes or the component unmounts.
- Show a useful empty state when no results match.

## Query history

- Store executed search queries in a recent-history list.
- Keep the newest query first, avoid duplicate consecutive entries, and
  limit the visible history to 8 entries.
- Selecting a history item must restore and execute that query.
- Provide a way to clear the history.

## Federated sources and facets

- Search at least four distinct sources, such as Documents, People,
  Projects, and Support Tickets.
- Display source filters and allow users to include or exclude sources.
- Provide faceted filters for result category and status. Facets must
  update the visible results and counts.
- Search text, selected sources, and facets must combine rather than
  overwrite one another.
- Provide a clear-filters action.

## Nested query builder

- Include a query builder that supports multiple rules and nested groups.
- Each rule must have a field, operator, and value.
- Support at least `AND` and `OR` group logic.
- Support a nested group inside another group.
- Provide controls to add and remove rules and groups.
- Supported fields must include title, category, source, status, and tag.
- Supported operators must include at least `contains` and `equals`.
- Apply the query-builder expression together with the global search and
  facet filters.

## Saved presets

- Allow the current search configuration to be saved with a user-entered
  preset name.
- A saved preset must retain the query, source selections, facet
  selections, and query-builder rules.
- Selecting a preset must restore and apply its saved configuration.
- Allow a saved preset to be deleted.
- Do not save an empty preset name.

## Categorized results and navigation

- Group matching results by category and display a result count for
  each group.
- Each result must show a title, description, source, category, and
  status.
- Provide a keyboard-accessible result list. Arrow keys move the active
  result and Enter opens/selects it.
- Visually distinguish the active result and expose its selected state
  accessibly.
- Show a result detail panel or dialog when a result is opened, with a
  way to close it.

## Partial-source failure handling

- Provide a deterministic control to simulate one source failing.
- A failed source must not cause the entire search to fail.
- Show which source failed and a clear error message in a dedicated
  status area.
- Continue displaying results from healthy sources.
- Exclude unavailable-source results from result counts.
- Allow the user to retry the failed source. A retry must restore that
  source's results without clearing the current query or filters.

## Required test IDs

Use these exact IDs:

- `search-explorer`
- `search-input`
- `search-button`
- `search-suggestions`
- `search-history`
- `clear-history`
- `source-filters`
- `source-filter`
- `faceted-filters`
- `category-filter`
- `status-filter`
- `clear-filters`
- `query-builder`
- `query-group-logic`
- `add-query-rule`
- `add-query-group`
- `query-rule`
- `query-rule-field`
- `query-rule-operator`
- `query-rule-value`
- `remove-query-rule`
- `saved-presets`
- `preset-name`
- `save-preset`
- `preset-item`
- `delete-preset`
- `search-results`
- `result-group`
- `search-result`
- `result-detail`
- `close-result-detail`
- `source-failure-toggle`
- `source-failures`
- `retry-source`
- `empty-results`

## Implementation constraints

- Implement the experience in `src/App.jsx`.
- Use React state for all interactive behavior.
- Use accessible labels, buttons, and appropriate list, dialog, or
  region semantics.
- Keep the interface usable at desktop and narrow viewport widths.
- Use deterministic local data and deterministic source-failure
  simulation.
- Do not add external packages or separate CSS files.

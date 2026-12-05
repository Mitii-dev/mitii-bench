# GraphQL Schema Explorer

Build an interactive GraphQL Schema Explorer in the React application. Users must be able to browse schema types, inspect fields and their arguments, search the schema, and navigate between related types.

Implement the application in `src/App.jsx`.

## Requirements

### 1. Schema overview

- Display a schema explorer workspace with a searchable list of GraphQL types.
- Include the following types in the sample schema:
  - Query
  - User
  - Post
  - Comment
  - ID
  - String
  - Int
  - DateTime
- Clearly distinguish object types and scalar types.
- Show the selected type's name, kind, and description.

### 2. Type and field inspection

- Selecting a type must display its fields.
- Each field must show its name, return type, and description.
- Fields with arguments must expose their argument names, types, and descriptions.
- Display whether an argument is required.
- Represent list and non-null GraphQL types accurately, such as `[Post!]!` and `ID!`.

### 3. Search

- Provide a search input that filters types and fields.
- Search must be case-insensitive.
- Matching a field must make its parent type discoverable in the results.
- Selecting a search result must open the corresponding type.
- Clearing the search must restore the complete type list.

### 4. Relationship navigation

- GraphQL type references in field return types must be interactive.
- Selecting a referenced type must open its details.
- Support navigation through multiple related types.
- Provide a way to return to the previously selected type.
- Scalar references must not behave like navigable object types.

### 5. Interaction and accessibility

- Use semantic buttons for selectable types and navigable references.
- Provide accessible labels for the search input and navigation controls.
- Show a useful empty state when a search has no matches.
- Show a useful state when no type is selected, if applicable.
- Keep the interface usable at desktop and narrower viewport widths.

## Required test IDs

Use these exact test IDs:

- `schema-explorer`
- `schema-search`
- `type-list`
- `type-item`
- `type-details`
- `field-list`
- `field-item`
- `field-arguments`
- `type-reference`
- `navigation-back`
- `search-empty-state`

## Constraints

- Use React and JavaScript.
- Do not add third-party dependencies.
- Implement the application in `src/App.jsx`.
- Keep styling in the main component; do not create a separate CSS file.
- Use a deterministic in-memory sample schema. No GraphQL server or network request is required.

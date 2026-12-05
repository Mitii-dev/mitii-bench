# Diagram Template Library

Build a React application that allows users to manage reusable diagram templates.

Implement the application in `src/App.jsx`.

## Template Library

- Display a collection of predefined diagram templates.
- Each template must include a name, description, category, nodes, and connections.
- Organize templates into categories: Flowchart, Architecture, Process, and Network.
- Display each template's name, description, and category.

## Search and Filtering

- Provide a search input with the accessible label `Search templates`.
- Search by template name and description.
- Provide a category filter with an option to display all categories.
- Search and category filtering must work together.
- Display an empty state when no templates match.

## Create Templates

- Provide an action to create a new template.
- Collect the template's name, description, category, diagram nodes, and connections.
- Accept diagram nodes and connections as newline-separated values.
- Require a non-empty template name and at least one node.
- Add successfully created templates to the library.
- Newly created templates must be searchable, filterable, and previewable.

## Preview Templates

- Provide a preview action for every template.
- Display the selected template's name, description, category, nodes, and connections.
- Allow users to close the preview and return to the library.

## Instantiate Templates

- Provide a `Use Template` action in the preview.
- Create a separate diagram instance using the selected template's content.
- Display created instances in a dedicated My Diagrams section.
- Preserve the original template when an instance is created.
- Allow users to preview their created instances.

## State and Interaction

- All interactions must work without reloading the page.
- Keep library templates and diagram instances separate.
- Show feedback when a template is created or instantiated.
- Ensure empty states and form validation are handled.

Keep the implementation in `src/App.jsx`. Do not create a separate CSS file.

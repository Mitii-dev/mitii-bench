# Schema-Driven Page Renderer

Build a React page renderer that generates a configurable page from a JSON schema. The renderer must validate the schema, support reusable blocks, and display a fallback for widget types it does not recognize.

Implement the application in `src/App.jsx`.

## Schema format

The schema must use this structure:

- `page`: an object containing a required string `title` and an optional string `description`.
- `blocks`: an object whose keys are reusable block names. Each value contains a `type` and a `props` object.
- `widgets`: an array of widget definitions. Each widget has a unique string `id`, a string `type`, and an optional `props` object.
- A widget with `type: "reuse"` must provide a `block` property referencing a key in `blocks`.

Example:

{
"page": {
"title": "Product Overview",
"description": "A configurable product page"
},
"blocks": {
"welcome": {
"type": "heading",
"props": {
"text": "Welcome to the platform",
"level": 2
}
}
},
"widgets": [
{
"id": "intro",
"type": "text",
"props": {
"text": "This page is generated from JSON."
}
},
{
"id": "welcome-instance",
"type": "reuse",
"block": "welcome"
}
]
}

## Supported widgets

Implement these widget types:

- `heading`: render `props.text` as a heading. Support heading levels 1 through 6; use level 2 when the level is invalid or omitted.
- `text`: render `props.text` as paragraph content.
- `card`: render `props.title` and `props.description` inside a card-like container.
- `button`: render a button using `props.label`. It does not need to perform an action.
- `reuse`: render the referenced reusable block using its declared widget type and props.

For an unrecognized widget type, render a visible fallback that identifies the unsupported type. Unknown widget types must not invalidate an otherwise structurally valid schema.

## Validation

Validate the parsed schema before rendering it.

At minimum, validate:

- The root value is an object.
- `page` is an object with a non-empty string `title`.
- `blocks` is an object.
- `widgets` is an array.
- Every widget has a non-empty string `id` and `type`.
- Widget IDs are unique.
- If supplied, widget `props` must be an object.
- Every `reuse` widget references an existing block.
- Every reusable block has a non-empty `type` and an object `props`.

Display validation errors in a visible validation area. Do not render the page when the schema is invalid.

## Interactions

- Provide a JSON textarea preloaded with a working example schema.
- Provide a button to validate and render the current textarea contents.
- Display a success state when the schema is valid.
- Display readable validation or JSON parsing errors when the schema is invalid.
- Preserve the entered JSON when validation fails so it can be corrected.
- Render the page title, optional description, and widgets after successful validation.
- Render reusable blocks wherever they are referenced.
- Render an unknown-widget fallback instead of crashing when a widget type is unsupported.

## Required test IDs

Use these exact IDs:

- `schema-editor`
- `render-schema`
- `validation-errors`
- `page-renderer`
- `page-title`
- `unknown-widget`
- `reusable-block`

The application must work in the supplied React starter without additional packages.

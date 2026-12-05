# Rich Text Editor

Build a rich-text and Markdown editor in React. Users must be able to write
Markdown, apply formatting through a toolbar, and see a synchronized preview.

## Editor

- Provide a multiline editor with `data-testid="markdown-input"`.
- Provide a formatting toolbar with controls for bold, italic, strikethrough,
  inline code, heading, unordered list, ordered list, blockquote, link, and
  code block.
- Use Markdown syntax as the editor's source content.
- Formatting actions must apply to the selected text when a selection exists.
- When no text is selected, insert the formatting syntax and position the caret
  inside the editable portion.
- Preserve the selection or caret position after toolbar interactions.
- Update the toolbar's active state when the current selection is formatted.

## Markdown preview

- Render a live preview that updates when the editor content changes.
- Support paragraphs, headings, bold, italic, strikethrough, inline code,
  fenced code blocks, blockquotes, ordered lists, unordered lists, and links.
- Display code blocks separately from inline code.
- Do not interpret raw HTML entered by the user as executable markup.
- Reject unsafe link protocols such as `javascript:` and `data:`.

## History

- Provide Undo and Redo controls.
- Undo must restore the previous editor content.
- Redo must restore the content that was undone.
- Disable Undo and Redo when the corresponding action is unavailable.

## Content handling

- Treat editor content as untrusted input.
- Escape raw HTML and prevent script execution in the preview.
- Validate link destinations before rendering them.
- Keep the editor usable when content contains malformed Markdown or unsafe
  markup.

## Required test IDs

- `rich-text-editor`
- `markdown-input`
- `format-bold`
- `format-italic`
- `format-strikethrough`
- `format-inline-code`
- `format-heading`
- `format-unordered-list`
- `format-ordered-list`
- `format-blockquote`
- `format-link`
- `format-code-block`
- `history-undo`
- `history-redo`
- `markdown-preview`

## Implementation

Implement the application in `src/App.jsx` using the `react-js` starter.
Keep the styling in the main component. Do not add a separate CSS file.

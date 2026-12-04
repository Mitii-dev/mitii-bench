# Content Management Workspace

Build a responsive content management workspace in `src/App.jsx` using React.

## Page management and editing

- Display a page list containing at least three sample pages with distinct titles, slugs, and publishing states.
- Allow selecting a page and editing its title, slug, body, meta title, meta description, and canonical URL.
- Changes must update the selected page's editor state.
- Provide a save action. Saving creates a revision and updates the page's saved state.
- Warn users when navigating away from unsaved edits, or provide an equivalent explicit unsaved-changes indicator.

## Reusable templates

- Provide a template library with at least three templates.
- Applying a template updates the selected page's editable content.
- Applying a template must not silently publish the page.
- Make the selected template identifiable in the interface.

## SEO preview

- Display a search-result preview using the selected page's meta title, meta description, and slug.
- Update the preview when metadata changes.
- Show character counts and indicate when the title or description exceeds recommended limits.
- Allow a canonical URL to be edited.

## Internal-link audit

- Inspect links in the selected page body.
- Identify internal links and report links whose target slug does not match an existing page.
- Show the link text and unresolved target.
- Recalculate the audit when page content changes.

## Redirect manager

- List configured redirects with source path, destination path, and status.
- Allow adding a redirect.
- Validate that source and destination are non-empty, start with `/`, and are not identical.
- Prevent duplicate source paths.
- Allow deleting a redirect.

## Revision history

- Show saved revisions for the selected page, newest first.
- Each revision must include a revision identifier and timestamp or readable save label.
- Allow restoring a revision. Restoring updates the editor and marks the page as having unsaved changes until saved again.

## Publishing workflow

- Support `Draft`, `In Review`, `Scheduled`, and `Published` states.
- Allow submitting a draft for review.
- Allow scheduling a page only when a valid future date and time are supplied.
- Allow publishing a page only when content validation has no blocking errors.
- Publishing must update the page's status.
- Do not perform real network requests or publish externally.

## Content validation

Validate the selected page and show actionable messages for:

- Missing page title.
- Missing or invalid slug.
- Empty body content.
- Missing meta title.
- Missing meta description.
- Meta title or description exceeding the displayed recommended limits.
- Broken internal links.

Distinguish blocking errors from non-blocking SEO warnings. Publishing must be blocked by blocking errors.

## Required interface

Provide the following test IDs:

- `content-management-workspace`
- `page-editor`
- `template-library`
- `seo-preview`
- `internal-link-audit`
- `redirect-manager`
- `revision-history`
- `publishing-status`
- `content-validation`

Use accessible labels and semantic buttons, inputs, and text areas. All interactions must work with keyboard input.

## Implementation constraints

- Implement the application in `src/App.jsx`.
- Use React state; do not add external dependencies.
- Keep styling in the component using inline styles.
- Export `App` as both a named and default export.
- Use deterministic sample content and local state only.

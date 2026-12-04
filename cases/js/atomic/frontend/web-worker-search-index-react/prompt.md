# Worker Search Index Builder

Build a React interface that creates and maintains a searchable document
index inside a Web Worker. The main thread must remain responsive while
the worker builds the index, reports progress, handles cancellation,
searches documents, and applies incremental updates.

## Requirements

1. Implement the UI in `src/App.jsx`.
2. Implement reusable indexing logic in `src/searchIndex.js`.
3. Implement the worker in `src/search.worker.js`.
4. Create the worker using a module Worker and a URL relative to
   `import.meta.url`.
5. Keep the index and indexing operations inside the worker. Do not
   perform index construction on the main thread.
6. Support building an index from the initial documents.
7. Report build progress as a percentage from 0 to 100.
8. Support cancellation while a build is running. A cancelled build
   must not report completion or replace the current index with a
   partially built index.
9. Support searching after a successful build.
10. Support adding a new document or updating an existing document
    without rebuilding the entire index.
11. Updating an existing document must remove its old searchable terms.
12. Display worker errors and handle worker cleanup when the component
    unmounts.

## Initial documents

Use these documents:

- `doc-1`: title "React Workers", content "Web Workers keep React interfaces responsive."
- `doc-2`: title "Search Indexing", content "An inverted index maps searchable terms to documents."
- `doc-3`: title "JavaScript Performance", content "JavaScript workers support background processing."
- `doc-4`: title "Frontend Architecture", content "React applications can use workers for expensive tasks."

## Search behavior

- Search is case-insensitive.
- Split the query into normalized words.
- Return documents containing every query word.
- Rank results by the number of matching term occurrences, descending.
- Return each matching document once.
- An empty query returns no results.

## Incremental update behavior

- Each document has a unique `id`, `title`, and `content`.
- Adding a document inserts it into the index.
- Updating a document with an existing ID replaces its previous content.
- Search results must reflect updates immediately after the worker
  confirms the update.
- Do not rebuild the complete index for an incremental update.

## Worker communication

Use messages with a `type` and `requestId`.

The UI must support these worker message types:

- `build`: request index construction with a documents array.
- `cancel`: request cancellation of an active build using its request ID.
- `search`: request a search with a query.
- `update`: add or replace one document.

Worker responses must identify the originating request and use these
response types:

- `progress`: includes `requestId` and `progress`.
- `built`: includes `requestId` and the indexed document count.
- `cancelled`: includes the cancelled build's `requestId`.
- `results`: includes `requestId` and a `results` array.
- `updated`: includes `requestId` and the updated document ID.
- `error`: includes `requestId` and an error message.

## Interface

Provide:

- A button with `data-testid="build-index"`.
- A button with `data-testid="cancel-build"`.
- A progress element with `data-testid="build-progress"`.
- A status element with `data-testid="build-status"`.
- A search input with `data-testid="search-input"`.
- A search button with `data-testid="search-button"`.
- A results container with `data-testid="search-results"`.
- An update document ID input with `data-testid="document-id"`.
- A document title input with `data-testid="document-title"`.
- A document content input with `data-testid="document-content"`.
- An update button with `data-testid="update-document"`.
- An error element with `data-testid="worker-error"` when an error exists.

Disable search and document updates until the index has been built
successfully. Disable the build button while a build is active. Enable
cancellation only while a build is active.

Show clear building, completed, cancelled, and error states.

The worker must yield between build batches so that cancellation
messages can be processed. Ignore responses belonging to stale or
unrelated requests.

Use `new Worker(new URL("./search.worker.js", import.meta.url), {
type: "module"
})` or an equivalent module-worker construction.

Keep all necessary UI styling inside `src/App.jsx`. Do not add CSS files.

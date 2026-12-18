Implement a Bookmark Manager.

- **Bookmark Catalog** (`data-testid="bookmark-catalog"`): Displays three items: Article 1, Article 2, and Article 3. Each item has a unique ID (`article-1`, `article-2`, `article-3`).
- **Add Bookmark Button** (`data-testid="add-bookmark-{id}"`): Adds the corresponding article to the saved bookmarks.
- **Saved Bookmarks** (`data-testid="saved-bookmarks"`): Displays all currently saved articles.
- **Saved Bookmark** (`data-testid="bookmark-{id}"`): Represents an individual saved article.
- **Remove Bookmark Button** (`data-testid="remove-bookmark-{id}"`): Removes the corresponding article from saved bookmarks.
- **Bookmark Count** (`data-testid="bookmark-count"`): Displays the current number of saved bookmarks.
- Adding an article that is already saved must not create a duplicate.
- Removing an article must update its saved status and the bookmark count.
- Adding a previously removed article must save it again.
- The bookmark count must always match the number of saved articles.

For `next-js`, implement the page in `app/page.js` as a Client Component.

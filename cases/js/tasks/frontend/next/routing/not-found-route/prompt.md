Implement a custom Not Found page for unknown URLs using the Next.js App Router.

- **Not Found Page** (`data-testid="not-found-page"`): Displays a custom 404 page when a user visits an unknown URL.
- **Home Navigation Link** (`data-testid="home-link"`): Provides navigation back to the application's home page.
- **Home Page** (`data-testid="home-page"`): Displays the home page content.

Behavior requirements:

- Visiting an unknown URL must display the custom Not Found page.
- The Not Found page must provide a working home navigation link.
- Clicking the home navigation link must navigate to the home page.
- The home page must be displayed after navigation, instead of the Not Found page.

Use the Next.js App Router conventions. Implement the home page in `app/page.js` and the custom not-found page using the appropriate App Router convention.

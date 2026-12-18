Implement a Recently Viewed Items component.

- **Item Catalog** (`data-testid="item-catalog"`): Displays six available items: Item 1 through Item 6. Each item has a unique ID (`item-1` through `item-6`).
- **View Item Button** (`data-testid="view-item-{id}"`): Adds the corresponding item to the recently viewed list.
- **Recently Viewed List** (`data-testid="recently-viewed-list"`): Displays the items that have been viewed, with the most recently viewed item first.
- **Recently Viewed Item** (`data-testid="recently-viewed-{id}"`): Represents an individual item in the recently viewed list.
- **Remove Item Button** (`data-testid="remove-viewed-{id}"`): Removes the corresponding item from the recently viewed list.
- **Recently Viewed Count** (`data-testid="recently-viewed-count"`): Displays the current number of items in the list.

Behavior requirements:

- Viewing an item adds it to the beginning of the recently viewed list.
- Viewing an item that is already in the list must not create a duplicate. Instead, move that item to the beginning of the list.
- The list must contain no more than five items. When a sixth distinct item is viewed, remove the oldest item.
- Removing an item must update the list and its count.
- The count must always match the number of items in the recently viewed list.

Implement the page in `app/page.js` as a Next.js Client Component.

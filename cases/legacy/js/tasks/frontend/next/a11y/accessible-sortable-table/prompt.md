Create an accessible sortable table displaying team members.

Requirements:

- Display a semantic HTML table with two columns: Name and Department.
- Make the Name column sortable using a button labeled "Name" in its column header.
- Initially display these rows in this order:
  - Charlie — Engineering
  - Alice — Design
  - Bob — Marketing
- Clicking the Name button must sort the rows alphabetically by name in ascending order.
- Clicking it again must sort the rows in descending order.
- Each subsequent click must toggle between ascending and descending order.
- Set the `aria-sort` attribute on the Name column header:
  - Initially: `none`
  - After ascending sort: `ascending`
  - After descending sort: `descending`
- Keep the `aria-sort` value synchronized with the actual row order.

Implement the UI in `app/page.jsx` as a Next.js App Router page.

Use a Client Component where needed for interactive behavior. Do not add unnecessary dependencies.

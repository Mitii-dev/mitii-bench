# Accessible Landmarks

## Summary

Tests correct use of accessible page landmarks, including banner, navigation, main, and complementary regions and their required content.

## Starter

`next-js` — Next.js App Router.

Implement the page in `app/page.jsx`.

## Checks

- Build check verifies that the Next.js application builds.
- Declarative UI checks verify the four required landmark roles and their uniqueness.
- Hidden test verifies that navigation links, main headings, site identity, and supporting information are present in their appropriate landmarks.

## Run

```bash
pnpm case:dry-run frontend-accessible-landmarks-next
```

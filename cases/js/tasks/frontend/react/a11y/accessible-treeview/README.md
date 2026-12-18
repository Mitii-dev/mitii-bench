# Accessible Treeview

Tests hierarchical tree navigation, including Arrow Up/Down, Arrow
Left/Right, Home/End, parent-child navigation, collapsed-item visibility,
and expanded-state accessibility.

## Requirements

- Semantic tree, treeitem, and group roles.
- Accessible tree and item names.
- Correct initial expanded states.
- ArrowUp and ArrowDown navigation.
- ArrowRight expansion and child navigation.
- ArrowLeft collapse and parent navigation.
- Home and End navigation.
- Correct navigation boundary behavior.
- Correct `aria-expanded` states.
- Roving Tab sequence.
- Collapsed descendants are not accessible or keyboard-accessible.

## Checks

- React build check.
- Hidden behavioral tests for keyboard navigation and accessibility
  requirements.

## Local verify

```bash
pnpm case:validate
pnpm case:dry-run frontend-accessible-treeview-react
```

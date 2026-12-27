import { useCompare } from "../compare/CompareContext.jsx";

export function CompareToggle({ productId }) {
  const { has, toggle } = useCompare();
  const selected = has(productId);
  return (
    <button type="button" data-testid="compare-toggle" aria-pressed={selected} onClick={() => toggle(productId)}>
      {selected ? "✓ Comparing" : "Compare"}
    </button>
  );
}

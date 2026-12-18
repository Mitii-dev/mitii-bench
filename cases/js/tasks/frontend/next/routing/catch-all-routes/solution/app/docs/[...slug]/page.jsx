export default function DocumentationPage({ params }) {
  const segments = params.slug ?? [];

  return (
    <main data-testid="documentation-page">
      <h1>Documentation</h1>

      <ol data-testid="route-segments">
        {segments.map((segment, index) => (
          <li key={`${segment}-${index}`} data-testid="route-segment">
            {segment}
          </li>
        ))}
      </ol>
    </main>
  );
}

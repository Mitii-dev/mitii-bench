import { useState } from "react";

const sections = [
  {
    id: "shipping",
    title: "Shipping",
    content: "Information about shipping and delivery.",
  },
  {
    id: "returns",
    title: "Returns",
    content: "Information about returns and refunds.",
  },
];

export function App() {
  const [expanded, setExpanded] = useState({});

  const toggleSection = (id) => {
    setExpanded((current) => ({
      ...current,
      [id]: !current[id],
    }));
  };

  return (
    <div>
      {sections.map((section) => {
        const isExpanded = Boolean(expanded[section.id]);
        const buttonId = `accordion-button-${section.id}`;
        const panelId = `accordion-panel-${section.id}`;

        return (
          <section key={section.id}>
            <h3>
              <button
                id={buttonId}
                type="button"
                aria-expanded={isExpanded}
                aria-controls={panelId}
                onClick={() => toggleSection(section.id)}
              >
                {section.title}
              </button>
            </h3>

            <div
              id={panelId}
              role="region"
              aria-labelledby={buttonId}
              hidden={!isExpanded}
            >
              {section.content}
            </div>
          </section>
        );
      })}
    </div>
  );
}

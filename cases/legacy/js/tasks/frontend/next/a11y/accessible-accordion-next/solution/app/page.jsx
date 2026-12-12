"use client";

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

export default function Page() {
  const [expanded, setExpanded] = useState({});

  const toggleSection = (id) => {
    setExpanded((current) => ({
      ...current,
      [id]: !current[id],
    }));
  };

  return (
    <main>
      {sections.map((section) => {
        const isExpanded = Boolean(expanded[section.id]);
        const buttonId = `accordion-button-${section.id}`;
        const panelId = `accordion-panel-${section.id}`;

        return (
          <section key={section.id}>
            <h2>
              <button
                id={buttonId}
                type="button"
                aria-expanded={isExpanded}
                aria-controls={panelId}
                onClick={() => toggleSection(section.id)}
              >
                {section.title}
              </button>
            </h2>

            <div id={panelId} aria-labelledby={buttonId} hidden={!isExpanded}>
              {section.content}
            </div>
          </section>
        );
      })}
    </main>
  );
}

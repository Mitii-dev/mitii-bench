"use client";

import { useRef, useState } from "react";

const tabs = [
  {
    id: "overview",
    label: "Overview",
    content: "Overview content",
  },
  {
    id: "activity",
    label: "Activity",
    content: "Activity content",
  },
  {
    id: "settings",
    label: "Settings",
    content: "Settings content",
  },
];

export default function Page() {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const tabsRef = useRef([]);

  const selectTab = (index) => {
    setSelectedIndex(index);
  };

  const handleKeyDown = (event, index) => {
    let nextIndex = index;

    switch (event.key) {
      case "ArrowRight":
        nextIndex = (index + 1) % tabs.length;
        break;
      case "ArrowLeft":
        nextIndex = (index - 1 + tabs.length) % tabs.length;
        break;
      case "Home":
        nextIndex = 0;
        break;
      case "End":
        nextIndex = tabs.length - 1;
        break;
      default:
        return;
    }

    event.preventDefault();
    setSelectedIndex(nextIndex);
    tabsRef.current[nextIndex]?.focus();
  };

  return (
    <main>
      <div role="tablist" aria-label="Main sections" data-testid="tabs-list">
        {tabs.map((tab, index) => (
          <button
            key={tab.id}
            ref={(element) => {
              tabsRef.current[index] = element;
            }}
            type="button"
            role="tab"
            id={`tab-${tab.id}`}
            data-testid={`tab-${tab.id}`}
            aria-selected={selectedIndex === index}
            aria-controls={`panel-${tab.id}`}
            tabIndex={selectedIndex === index ? 0 : -1}
            onClick={() => selectTab(index)}
            onKeyDown={(event) => handleKeyDown(event, index)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {tabs.map((tab, index) => (
        <div
          key={tab.id}
          role="tabpanel"
          id={`panel-${tab.id}`}
          data-testid={`panel-${tab.id}`}
          aria-labelledby={`tab-${tab.id}`}
          hidden={selectedIndex !== index}
          tabIndex={0}
        >
          {tab.content}
        </div>
      ))}
    </main>
  );
}

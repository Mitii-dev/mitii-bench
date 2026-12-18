"use client";

import { useState } from "react";

const fruits = ["Mango", "Mandarin", "Peach", "Pear"];

export default function Page() {
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const filteredFruits = fruits.filter((fruit) =>
    fruit.toLowerCase().startsWith(query.toLowerCase()),
  );

  const selectFruit = (fruit) => {
    setQuery(fruit);
    setIsOpen(false);
    setActiveIndex(-1);
  };

  const handleKeyDown = (event) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();

      if (!isOpen) {
        setIsOpen(true);
        setActiveIndex(filteredFruits.length > 0 ? 0 : -1);
        return;
      }

      setActiveIndex((current) =>
        Math.min(current + 1, filteredFruits.length - 1),
      );
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();

      if (!isOpen) {
        setIsOpen(true);
        setActiveIndex(filteredFruits.length - 1);
        return;
      }

      setActiveIndex((current) => Math.max(current - 1, 0));
    }

    if (event.key === "Enter" && isOpen && activeIndex >= 0) {
      event.preventDefault();
      selectFruit(filteredFruits[activeIndex]);
    }

    if (event.key === "Escape") {
      setIsOpen(false);
      setActiveIndex(-1);
    }
  };

  const handleChange = (event) => {
    setQuery(event.target.value);
    setIsOpen(true);
    setActiveIndex(-1);
  };

  return (
    <main>
      <label htmlFor="fruit-combobox">Fruit</label>

      <input
        id="fruit-combobox"
        type="text"
        role="combobox"
        aria-label="Fruit"
        aria-autocomplete="list"
        aria-expanded={isOpen}
        aria-controls="fruit-listbox"
        aria-activedescendant={
          isOpen && activeIndex >= 0 ? `fruit-option-${activeIndex}` : undefined
        }
        value={query}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
      />

      <ul id="fruit-listbox" role="listbox" hidden={!isOpen}>
        {isOpen &&
          filteredFruits.map((fruit, index) => (
            <li
              id={`fruit-option-${index}`}
              key={fruit}
              role="option"
              aria-selected={activeIndex === index}
            >
              {fruit}
            </li>
          ))}
      </ul>
    </main>
  );
}

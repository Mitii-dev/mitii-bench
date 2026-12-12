"use client";

import { useEffect, useRef, useState } from "react";

const menuItems = ["View profile", "Settings", "Help"];

export default function Page() {
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [selectedItem, setSelectedItem] = useState("");

  const triggerRef = useRef(null);
  const itemRefs = useRef([]);

  useEffect(() => {
    if (isOpen) {
      itemRefs.current[activeIndex]?.focus();
    }
  }, [isOpen, activeIndex]);

  const openMenu = (index = 0) => {
    setActiveIndex(index);
    setIsOpen(true);
  };

  const closeMenu = () => {
    setIsOpen(false);
    triggerRef.current?.focus();
  };

  const selectItem = (item) => {
    setSelectedItem(item);
    closeMenu();
  };

  const handleTriggerKeyDown = (event) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      openMenu(0);
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      openMenu(menuItems.length - 1);
    }
  };

  const handleMenuKeyDown = (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      closeMenu();
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((current) => (current + 1) % menuItems.length);
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex(
        (current) => (current - 1 + menuItems.length) % menuItems.length,
      );
    }
  };

  return (
    <main>
      <h1>Account</h1>

      <button
        ref={triggerRef}
        id="account-menu-button"
        type="button"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls="account-menu"
        onClick={() => (isOpen ? closeMenu() : openMenu(0))}
        onKeyDown={handleTriggerKeyDown}
      >
        Account options
      </button>

      <div
        id="account-menu"
        role="menu"
        aria-labelledby="account-menu-button"
        hidden={!isOpen}
        onKeyDown={handleMenuKeyDown}
      >
        {menuItems.map((item, index) => (
          <button
            key={item}
            ref={(element) => {
              itemRefs.current[index] = element;
            }}
            type="button"
            role="menuitem"
            tabIndex={activeIndex === index ? 0 : -1}
            onFocus={() => setActiveIndex(index)}
            onClick={() => selectItem(item)}
          >
            {item}
          </button>
        ))}
      </div>

      {selectedItem && <p role="status">Selected: {selectedItem}</p>}
    </main>
  );
}

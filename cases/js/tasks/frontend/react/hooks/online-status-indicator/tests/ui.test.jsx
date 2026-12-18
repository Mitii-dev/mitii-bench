import { afterEach, describe, expect, it } from "vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
import { App } from "../src/App.jsx";

const originalOnlineDescriptor = Object.getOwnPropertyDescriptor(
  navigator,
  "onLine",
);

function setBrowserOnlineStatus(isOnline) {
  Object.defineProperty(navigator, "onLine", {
    configurable: true,
    value: isOnline,
  });
}

afterEach(() => {
  cleanup();

  if (originalOnlineDescriptor) {
    Object.defineProperty(navigator, "onLine", originalOnlineDescriptor);
  } else {
    delete navigator.onLine;
  }
});

describe("online-status-indicator", () => {
  it("displays the initial Offline status", () => {
    setBrowserOnlineStatus(false);
    render(<App />);

    expect(screen.getByRole("status")).toHaveTextContent("Offline");
  });

  it("displays the initial Online status", () => {
    setBrowserOnlineStatus(true);
    render(<App />);

    expect(screen.getByRole("status")).toHaveTextContent("Online");
  });

  it("updates the status when connectivity changes", () => {
    setBrowserOnlineStatus(true);
    render(<App />);

    expect(screen.getByRole("status")).toHaveTextContent("Online");

    act(() => {
      window.dispatchEvent(new Event("offline"));
    });

    expect(screen.getByRole("status")).toHaveTextContent("Offline");

    act(() => {
      window.dispatchEvent(new Event("online"));
    });

    expect(screen.getByRole("status")).toHaveTextContent("Online");
  });
});

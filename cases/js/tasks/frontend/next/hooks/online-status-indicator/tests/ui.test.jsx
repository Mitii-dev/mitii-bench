import { afterEach, describe, expect, it } from "vitest";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import Page from "../app/page.jsx";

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
  it("displays the initial Offline status", async () => {
    setBrowserOnlineStatus(false);

    render(<Page />);

    await waitFor(() => {
      expect(screen.getByRole("status")).toHaveTextContent("Offline");
    });
  });

  it("displays the initial Online status", async () => {
    setBrowserOnlineStatus(true);

    render(<Page />);

    await waitFor(() => {
      expect(screen.getByRole("status")).toHaveTextContent("Online");
    });
  });

  it("updates the status when connectivity changes", async () => {
    setBrowserOnlineStatus(true);

    render(<Page />);

    await waitFor(() => {
      expect(screen.getByRole("status")).toHaveTextContent("Online");
    });

    act(() => {
      setBrowserOnlineStatus(false);
      window.dispatchEvent(new Event("offline"));
    });

    await waitFor(() => {
      expect(screen.getByRole("status")).toHaveTextContent("Offline");
    });

    act(() => {
      setBrowserOnlineStatus(true);
      window.dispatchEvent(new Event("online"));
    });

    await waitFor(() => {
      expect(screen.getByRole("status")).toHaveTextContent("Online");
    });
  });
});

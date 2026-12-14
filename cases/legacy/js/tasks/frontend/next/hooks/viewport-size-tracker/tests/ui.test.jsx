import { afterEach, describe, expect, it } from "vitest";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import Page from "../app/page.jsx";

const originalWidth = Object.getOwnPropertyDescriptor(window, "innerWidth");
const originalHeight = Object.getOwnPropertyDescriptor(window, "innerHeight");

function setViewportSize(width, height) {
  Object.defineProperty(window, "innerWidth", {
    configurable: true,
    value: width,
  });

  Object.defineProperty(window, "innerHeight", {
    configurable: true,
    value: height,
  });
}

afterEach(() => {
  cleanup();
  Object.defineProperty(window, "innerWidth", originalWidth);
  Object.defineProperty(window, "innerHeight", originalHeight);
});

describe("viewport-size-tracker", () => {
  it("displays and updates viewport dimensions after resizing", async () => {
    setViewportSize(1024, 768);

    render(<Page />);

    await waitFor(() => {
      expect(screen.getByText("Width: 1024px")).toBeInTheDocument();
      expect(screen.getByText("Height: 768px")).toBeInTheDocument();
    });

    act(() => {
      setViewportSize(1280, 900);
      window.dispatchEvent(new Event("resize"));
    });

    await waitFor(() => {
      expect(screen.getByText("Width: 1280px")).toBeInTheDocument();
      expect(screen.getByText("Height: 900px")).toBeInTheDocument();
    });
  });
});

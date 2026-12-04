import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { App } from "../src/App.jsx";

afterEach(() => {
  cleanup();
});

function setup() {
  render(<App />);
}

function getRenderCount(testId) {
  return Number(screen.getByTestId(testId).textContent);
}

describe("Selective Context Subscription", () => {
  it("renders all three independent consumers", () => {
    setup();

    expect(screen.getByTestId("profile-consumer")).toBeTruthy();
    expect(screen.getByTestId("theme-consumer")).toBeTruthy();
    expect(screen.getByTestId("notifications-consumer")).toBeTruthy();

    expect(getRenderCount("profile-render-count")).toBeGreaterThan(0);
    expect(getRenderCount("theme-render-count")).toBeGreaterThan(0);
    expect(getRenderCount("notifications-render-count")).toBeGreaterThan(0);
  });

  it("does not rerender unrelated consumers when the profile changes", () => {
    setup();

    const profileBefore = getRenderCount("profile-render-count");
    const themeBefore = getRenderCount("theme-render-count");
    const notificationsBefore = getRenderCount("notifications-render-count");

    fireEvent.change(screen.getByTestId("profile-name"), {
      target: { value: "Morgan Lee" },
    });

    expect(screen.getByTestId("profile-name").value).toBe("Morgan Lee");
    expect(screen.getByTestId("profile-consumer").textContent).toContain(
      "Morgan Lee",
    );

    expect(getRenderCount("profile-render-count")).toBeGreaterThan(
      profileBefore,
    );
    expect(getRenderCount("theme-render-count")).toBe(themeBefore);
    expect(getRenderCount("notifications-render-count")).toBe(
      notificationsBefore,
    );
  });

  it("does not rerender unrelated consumers when the theme changes", () => {
    setup();

    const profileBefore = getRenderCount("profile-render-count");
    const themeBefore = getRenderCount("theme-render-count");
    const notificationsBefore = getRenderCount("notifications-render-count");

    fireEvent.click(screen.getByTestId("theme-toggle"));

    expect(screen.getByTestId("theme-value").textContent).toBe("dark");

    expect(getRenderCount("theme-render-count")).toBeGreaterThan(themeBefore);
    expect(getRenderCount("profile-render-count")).toBe(profileBefore);
    expect(getRenderCount("notifications-render-count")).toBe(
      notificationsBefore,
    );
  });

  it("does not rerender unrelated consumers when notifications change", () => {
    setup();

    const profileBefore = getRenderCount("profile-render-count");
    const themeBefore = getRenderCount("theme-render-count");
    const notificationsBefore = getRenderCount("notifications-render-count");

    fireEvent.click(screen.getByTestId("notification-increment"));

    expect(screen.getByTestId("notification-count").textContent).toBe("4");

    expect(getRenderCount("notifications-render-count")).toBeGreaterThan(
      notificationsBefore,
    );

    expect(getRenderCount("profile-render-count")).toBe(profileBefore);
    expect(getRenderCount("theme-render-count")).toBe(themeBefore);
  });

  it("supports independent updates without losing previous context values", () => {
    setup();

    fireEvent.change(screen.getByTestId("profile-name"), {
      target: { value: "Taylor" },
    });
    fireEvent.click(screen.getByTestId("theme-toggle"));
    fireEvent.click(screen.getByTestId("notification-increment"));

    expect(screen.getByTestId("profile-name").value).toBe("Taylor");
    expect(screen.getByTestId("theme-value").textContent).toBe("dark");
    expect(screen.getByTestId("notification-count").textContent).toBe("4");
  });
});

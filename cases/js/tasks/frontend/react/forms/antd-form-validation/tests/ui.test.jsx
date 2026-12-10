import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, cleanup, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import { App } from "../src/App.jsx";

Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: vi.fn().mockImplementation((query) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
});

class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}
window.ResizeObserver = ResizeObserver;

async function typeAge(user, value) {
  const age = screen.getByTestId("antd-age");
  await user.clear(age);
  await user.type(age, String(value));
}

describe("antd-form-validation", () => {
  afterEach(() => cleanup());
  let user;
  beforeEach(() => {
    user = userEvent.setup();
  });

  it("renders the form, fields, and submit control", () => {
    render(<App />);
    expect(screen.getByTestId("antd-form")).toBeTruthy();
    expect(screen.getByTestId("antd-submit")).toBeTruthy();
    expect(screen.getByTestId("antd-username")).toBeTruthy();
    expect(screen.getByTestId("antd-age")).toBeTruthy();
  });

  it("surfaces required-field errors on empty submit", async () => {
    render(<App />);
    await user.click(screen.getByTestId("antd-submit"));
    await waitFor(() => {
      expect(document.querySelectorAll(".ant-form-item-explain-error").length).toBeGreaterThan(0);
    });
    expect(screen.queryByTestId("antd-form-status")).toBeNull();
  });

  it("rejects age below 18", async () => {
    render(<App />);
    await user.type(screen.getByTestId("antd-username"), "alice");
    await typeAge(user, 17);
    await user.click(screen.getByTestId("antd-submit"));
    await waitFor(() => {
      expect(document.querySelectorAll(".ant-form-item-explain-error").length).toBeGreaterThan(0);
    });
    expect(screen.queryByTestId("antd-form-status")).toBeNull();
  });

  it("rejects age above 99", async () => {
    render(<App />);
    await user.type(screen.getByTestId("antd-username"), "alice");
    await typeAge(user, 100);
    await user.click(screen.getByTestId("antd-submit"));
    await waitFor(() => {
      expect(document.querySelectorAll(".ant-form-item-explain-error").length).toBeGreaterThan(0);
    });
    expect(screen.queryByTestId("antd-form-status")).toBeNull();
  });

  it("accepts age 18", async () => {
    render(<App />);
    await user.type(screen.getByTestId("antd-username"), "alice");
    await typeAge(user, 18);
    await user.click(screen.getByTestId("antd-submit"));
    await waitFor(() => {
      expect(screen.getByTestId("antd-form-status")).toBeTruthy();
    });
  });

  it("accepts age 99", async () => {
    render(<App />);
    await user.type(screen.getByTestId("antd-username"), "alice");
    await typeAge(user, 99);
    await user.click(screen.getByTestId("antd-submit"));
    await waitFor(() => {
      expect(screen.getByTestId("antd-form-status")).toBeTruthy();
    });
  });

  it("keeps field errors visible after invalid submit", async () => {
    render(<App />);
    await user.click(screen.getByTestId("antd-submit"));
    await waitFor(() => {
      expect(document.querySelectorAll(".ant-form-item-explain-error").length).toBeGreaterThan(0);
    });
    expect(screen.getByTestId("antd-form")).toBeTruthy();
  });
});

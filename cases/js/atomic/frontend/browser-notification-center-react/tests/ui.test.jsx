import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  cleanup,
  render,
  screen,
  fireEvent,
  act,
  within,
} from "@testing-library/react";

import { App } from "../src/App.jsx";

let notificationCalls;
let originalDescriptor;

function setupNotification(permission = "granted") {
  notificationCalls = [];

  class MockNotification {
    constructor(title, options) {
      notificationCalls.push({ title, options });
    }

    static permission = permission;

    static requestPermission = vi.fn(async () => permission);
  }

  Object.defineProperty(window, "Notification", {
    configurable: true,
    writable: true,
    value: MockNotification,
  });

  return MockNotification;
}

function fillForm() {
  fireEvent.change(screen.getByTestId("notification-title"), {
    target: { value: "Meeting Reminder" },
  });

  fireEvent.change(screen.getByTestId("notification-message"), {
    target: { value: "Your meeting starts soon." },
  });

  fireEvent.change(screen.getByTestId("notification-delay"), {
    target: { value: "2" },
  });
}

function getNotificationItem() {
  return screen.getByTestId("notification-item");
}

describe("Browser Notification Center", () => {
  beforeEach(() => {
    vi.useFakeTimers();

    originalDescriptor = Object.getOwnPropertyDescriptor(
      window,
      "Notification",
    );

    setupNotification();
  });

  afterEach(() => {
    // Important: remove rendered React components after EVERY test.
    cleanup();

    vi.clearAllTimers();
    vi.useRealTimers();

    if (originalDescriptor) {
      Object.defineProperty(window, "Notification", originalDescriptor);
    } else {
      delete window.Notification;
    }
  });

  it("renders the notification center and permission state", () => {
    render(<App />);

    expect(screen.getByTestId("notification-center")).toBeInTheDocument();

    expect(screen.getByTestId("permission-status")).toHaveTextContent(
      "Permission granted",
    );

    expect(screen.getByTestId("notification-list")).toBeInTheDocument();
  });

  it("requests permission after user interaction", async () => {
    const MockNotification = setupNotification("default");

    // Initial permission is "default", but the user grants permission.
    MockNotification.requestPermission.mockResolvedValue("granted");

    render(<App />);

    await act(async () => {
      fireEvent.click(screen.getByTestId("request-permission"));
    });

    expect(MockNotification.requestPermission).toHaveBeenCalledOnce();

    expect(screen.getByTestId("permission-status")).toHaveTextContent(
      "Permission granted",
    );
  });

  it("schedules and delivers a notification", () => {
    render(<App />);

    fillForm();

    fireEvent.click(screen.getByTestId("schedule-notification"));

    expect(screen.getByText("Meeting Reminder")).toBeInTheDocument();

    expect(
      within(getNotificationItem()).getByText("pending"),
    ).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(2000);
    });

    expect(notificationCalls).toHaveLength(1);

    expect(notificationCalls[0].title).toBe("Meeting Reminder");

    expect(notificationCalls[0].options.body).toBe("Your meeting starts soon.");

    expect(
      within(getNotificationItem()).getByText("delivered"),
    ).toBeInTheDocument();
  });

  it("cancels a scheduled notification without delivering it", () => {
    render(<App />);

    fillForm();

    fireEvent.click(screen.getByTestId("schedule-notification"));

    fireEvent.click(screen.getByTestId("cancel-notification"));

    expect(
      within(getNotificationItem()).getByText("cancelled"),
    ).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(3000);
    });

    expect(notificationCalls).toHaveLength(0);
  });

  it("does not allow scheduling when permission is denied", () => {
    setupNotification("denied");

    render(<App />);

    expect(screen.getByTestId("schedule-notification")).toBeDisabled();

    expect(screen.getByTestId("permission-status")).toHaveTextContent(
      "Permission denied",
    );
  });

  it("handles unsupported browser environments", () => {
    delete window.Notification;

    render(<App />);

    expect(screen.getByTestId("permission-status")).toHaveTextContent(
      "Notifications unsupported",
    );

    expect(screen.getByRole("alert")).toHaveTextContent("does not support");

    expect(screen.getByTestId("schedule-notification")).toBeDisabled();
  });

  it("rejects invalid delay values", () => {
    render(<App />);

    fillForm();

    fireEvent.change(screen.getByTestId("notification-delay"), {
      target: { value: "0" },
    });

    fireEvent.submit(
      screen.getByTestId("schedule-notification").closest("form"),
    );

    expect(screen.getByRole("status")).toHaveTextContent(
      "Delay must be between 1 and 60 seconds.",
    );

    expect(notificationCalls).toHaveLength(0);
  });

  it("does not deliver pending notifications after unmount", () => {
    const { unmount } = render(<App />);

    fillForm();

    fireEvent.click(screen.getByTestId("schedule-notification"));

    unmount();

    act(() => {
      vi.advanceTimersByTime(3000);
    });

    expect(notificationCalls).toHaveLength(0);
  });
});

import { afterEach, describe, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { App } from "../src/App.jsx";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("Privacy and Consent Center", () => {
  it("renders all consent categories and keeps essential consent enabled", () => {
    render(<App />);

    expect(screen.getByTestId("privacy-consent-center")).toBeInTheDocument();
    expect(screen.getByTestId("consent-categories")).toBeInTheDocument();

    expect(
      screen.getByRole("checkbox", { name: "Essential consent" }),
    ).toBeChecked();
    expect(
      screen.getByRole("checkbox", { name: "Essential consent" }),
    ).toBeDisabled();

    expect(
      screen.getByRole("checkbox", { name: "Analytics consent" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("checkbox", { name: "Marketing consent" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("checkbox", { name: "Personalization consent" }),
    ).toBeInTheDocument();
  });

  it("saves consent preferences and updates the consent version", () => {
    render(<App />);

    const analytics = screen.getByRole("checkbox", {
      name: "Analytics consent",
    });

    fireEvent.click(analytics);

    expect(analytics).toBeChecked();
    expect(screen.getByText("Unsaved changes")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /save preferences/i }));

    expect(screen.getByText("All changes saved")).toBeInTheDocument();
    expect(
      screen.getByText("Your privacy preferences have been saved."),
    ).toBeInTheDocument();
    expect(screen.getByText("Saved policy version: v3.2")).toBeInTheDocument();

    expect(screen.getByText("Preferences updated")).toBeInTheDocument();
  });

  it("processes an export request and prevents duplicate active requests", async () => {
    vi.useFakeTimers();
    render(<App />);

    const exportButton = screen.getByTestId("export-request");

    fireEvent.click(exportButton);

    expect(screen.getAllByText("Processing")).toHaveLength(2);
    expect(exportButton).toBeDisabled();

    expect(screen.getByTestId("request-history")).toHaveTextContent(
      "EXPORT-00001",
    );

    await act(async () => {
      vi.advanceTimersByTime(2100);
    });

    expect(screen.getAllByText("Ready")).toHaveLength(2);
    expect(
      screen.getByRole("button", { name: "Download data" }),
    ).toBeInTheDocument();
    expect(exportButton).not.toBeDisabled();
  });

  it("requires explicit confirmation before scheduling account deletion", () => {
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: /delete my account/i }));

    expect(screen.getByRole("dialog")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /keep my account/i }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /delete my account/i }),
    ).toBeInTheDocument();
  });

  it("schedules deletion for 30 days and allows cancellation", () => {
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: /delete my account/i }));

    fireEvent.click(screen.getByRole("button", { name: /confirm deletion/i }));

    expect(screen.getByText("Deletion scheduled")).toBeInTheDocument();
    expect(screen.getByText("30 days remaining")).toBeInTheDocument();

    expect(screen.getByTestId("request-history")).toHaveTextContent(
      "DELETE-00001",
    );
    expect(screen.getByTestId("request-history")).toHaveTextContent(
      "Scheduled",
    );

    fireEvent.click(
      screen.getByRole("button", { name: /cancel deletion request/i }),
    );

    expect(
      screen.getByText(/your deletion request was cancelled/i),
    ).toBeInTheDocument();
    expect(screen.getByTestId("request-history")).toHaveTextContent(
      "Cancelled",
    );
    expect(
      screen.getByRole("button", { name: /delete my account/i }),
    ).toBeInTheDocument();
  });

  it("shows an empty request history before any requests are submitted", () => {
    render(<App />);

    expect(screen.getByTestId("request-history")).toHaveTextContent(
      "No privacy requests have been submitted.",
    );
  });
});

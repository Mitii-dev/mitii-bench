import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { App } from "../src/App.jsx";

const OWNED_ONE = "app-data:users";
const OWNED_TWO = "app-data:settings";
const OTHER_KEY = "user-preferences";

let originalStorageDescriptor;

function seedStorage() {
  localStorage.clear();
  localStorage.setItem(OWNED_ONE, JSON.stringify({ name: "Ada" }));
  localStorage.setItem(OWNED_TWO, JSON.stringify({ theme: "dark" }));
  localStorage.setItem(OTHER_KEY, JSON.stringify({ language: "en" }));
}

function mockStorageEstimate(
  estimate = vi.fn().mockResolvedValue({
    usage: 750,
    quota: 1000,
  }),
) {
  Object.defineProperty(navigator, "storage", {
    configurable: true,
    value: { estimate },
  });

  return estimate;
}

describe("Browser Storage Quota Monitor", () => {
  beforeEach(() => {
    originalStorageDescriptor = Object.getOwnPropertyDescriptor(
      navigator,
      "storage",
    );
    seedStorage();
    mockStorageEstimate();
  });

  afterEach(() => {
    cleanup();
    localStorage.clear();

    if (originalStorageDescriptor) {
      Object.defineProperty(navigator, "storage", originalStorageDescriptor);
    } else {
      delete navigator.storage;
    }
  });

  it("displays browser-reported usage, quota, and percentage", async () => {
    render(<App />);

    expect(await screen.findByTestId("storage-usage")).toHaveTextContent(
      "750 B",
    );
    expect(screen.getByTestId("storage-quota")).toHaveTextContent("1000 B");
    expect(screen.getByTestId("storage-percentage")).toHaveTextContent("75.0%");
    expect(screen.getByTestId("storage-pressure")).toHaveTextContent(
      "Elevated",
    );
  });

  it("classifies normal, elevated, and critical storage pressure", async () => {
    const estimate = vi
      .fn()
      .mockResolvedValueOnce({ usage: 500, quota: 1000 })
      .mockResolvedValueOnce({ usage: 800, quota: 1000 })
      .mockResolvedValueOnce({ usage: 950, quota: 1000 });

    mockStorageEstimate(estimate);
    render(<App />);

    expect(await screen.findByTestId("storage-pressure")).toHaveTextContent(
      "Normal",
    );

    fireEvent.click(screen.getByTestId("storage-refresh"));
    await waitFor(() => {
      expect(screen.getByTestId("storage-pressure")).toHaveTextContent(
        "Elevated",
      );
    });

    fireEvent.click(screen.getByTestId("storage-refresh"));
    await waitFor(() => {
      expect(screen.getByTestId("storage-pressure")).toHaveTextContent(
        "Critical",
      );
    });
  });

  it("refreshes the browser storage estimate", async () => {
    const estimate = mockStorageEstimate();

    render(<App />);

    await screen.findByText("750 B");

    fireEvent.click(screen.getByTestId("storage-refresh"));

    await waitFor(() => {
      expect(estimate).toHaveBeenCalledTimes(2);
    });
  });

  it("displays only application-owned localStorage entries", () => {
    render(<App />);

    const list = screen.getByTestId("owned-data-list");

    expect(within(list).getByText(OWNED_ONE)).toBeInTheDocument();
    expect(within(list).getByText(OWNED_TWO)).toBeInTheDocument();
    expect(within(list).queryByText(OTHER_KEY)).not.toBeInTheDocument();

    expect(screen.getByTestId("owned-entry-count")).toHaveTextContent(
      "2 entries",
    );
  });

  it("removes only selected application-owned entries", async () => {
    render(<App />);

    fireEvent.click(
      screen.getByRole("checkbox", { name: `Select ${OWNED_ONE}` }),
    );

    fireEvent.click(screen.getByTestId("cleanup-selected"));

    await waitFor(() => {
      expect(localStorage.getItem(OWNED_ONE)).toBeNull();
    });

    expect(localStorage.getItem(OWNED_TWO)).not.toBeNull();
    expect(localStorage.getItem(OTHER_KEY)).not.toBeNull();

    expect(screen.getByTestId("owned-entry-count")).toHaveTextContent(
      "1 entries",
    );
  });

  it("selects all application-owned entries and cleans them up", async () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("owned-select-all"));
    fireEvent.click(screen.getByTestId("cleanup-selected"));

    await waitFor(() => {
      expect(localStorage.getItem(OWNED_ONE)).toBeNull();
      expect(localStorage.getItem(OWNED_TWO)).toBeNull();
    });

    expect(localStorage.getItem(OTHER_KEY)).not.toBeNull();
    expect(
      screen.getByText("No application-owned data found."),
    ).toBeInTheDocument();
  });

  it("disables cleanup when no entries are selected", () => {
    render(<App />);

    expect(screen.getByTestId("cleanup-selected")).toBeDisabled();
  });

  it("handles unavailable quota values without displaying invalid percentages", async () => {
    mockStorageEstimate(vi.fn().mockResolvedValue({ usage: 100, quota: 0 }));

    render(<App />);

    expect(await screen.findByTestId("storage-percentage")).toHaveTextContent(
      "Unavailable",
    );
    expect(screen.getByTestId("storage-pressure")).toHaveTextContent(
      "Unavailable",
    );
  });

  it("handles storage estimate failures", async () => {
    mockStorageEstimate(
      vi.fn().mockRejectedValue(new Error("Storage unavailable")),
    );

    render(<App />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Unable to retrieve storage estimates",
    );
  });

  it("handles browsers without the Storage API", async () => {
    delete navigator.storage;

    render(<App />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Storage estimation is not supported",
    );
  });
});

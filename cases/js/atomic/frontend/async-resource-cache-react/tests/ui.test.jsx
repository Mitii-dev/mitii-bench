import React from "react";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { App, __resetResourceCacheForTests } from "../src/App.jsx";

describe("Async Resource Cache", () => {
  beforeEach(() => {
    __resetResourceCacheForTests();
  });

  afterEach(() => {
    cleanup();
    __resetResourceCacheForTests();
  });

  async function waitForSuccess() {
    await waitFor(() => {
      expect(screen.getByTestId("resource-status").textContent).toContain(
        "success",
      );
    });
  }

  it("renders both consumers and loads the default resource", async () => {
    render(<App />);

    expect(screen.getByTestId("resource-cache")).toBeTruthy();
    expect(screen.getByTestId("consumer-primary")).toBeTruthy();
    expect(screen.getByTestId("consumer-secondary")).toBeTruthy();

    await waitForSuccess();

    expect(screen.getAllByTestId("resource-data")).toHaveLength(2);
    expect(
      screen
        .getAllByTestId("resource-data")
        .every((element) => element.textContent.includes("Avery Johnson")),
    ).toBe(true);
  });

  it("deduplicates concurrent requests from both consumers", async () => {
    render(<App />);

    await waitForSuccess();

    expect(screen.getByTestId("request-count").textContent).toContain("1");
  });

  it("loads a different resource when selected", async () => {
    render(<App />);

    await waitForSuccess();

    fireEvent.click(screen.getByTestId("select-projects"));

    await waitFor(() => {
      expect(screen.getAllByTestId("resource-data")[0].textContent).toContain(
        "Website Redesign",
      );
    });

    expect(screen.getAllByTestId("resource-data")[1].textContent).toContain(
      "Website Redesign",
    );
  });

  it("forces a new request when refresh is clicked", async () => {
    render(<App />);

    await waitForSuccess();

    fireEvent.click(screen.getByTestId("refresh-resource"));

    await waitFor(() => {
      expect(screen.getByTestId("request-count").textContent).toContain("2");
      expect(screen.getByTestId("resource-status").textContent).toContain(
        "success",
      );
    });
  });

  it("keeps existing data visible while invalidated data is refreshed", async () => {
    render(<App />);

    await waitForSuccess();

    fireEvent.click(screen.getByTestId("invalidate-resource"));

    expect(screen.getByTestId("resource-status").textContent).toContain(
      "refreshing",
    );
    expect(screen.getAllByTestId("resource-data")[0].textContent).toContain(
      "Avery Johnson",
    );

    await waitFor(() => {
      expect(screen.getByTestId("resource-status").textContent).toContain(
        "success",
      );
    });
  });

  it("retries failed requests and exposes a manual retry after exhaustion", async () => {
    render(<App />);

    await waitForSuccess();

    fireEvent.click(screen.getByTestId("fail-next-request"));

    await waitFor(
      () => {
        expect(screen.getByTestId("resource-status").textContent).toContain(
          "error",
        );
        expect(screen.getByTestId("retry-resource")).toBeTruthy();
      },
      { timeout: 5000 },
    );

    expect(screen.getByTestId("request-count").textContent).toContain("4");

    fireEvent.click(screen.getByTestId("retry-resource"));

    await waitFor(() => {
      expect(screen.getByTestId("resource-status").textContent).toContain(
        "success",
      );
    });
  });

  it("shows stale cached data while a forced refresh is in progress", async () => {
    render(<App />);

    await waitForSuccess();

    const previousData = screen.getAllByTestId("resource-data")[0].textContent;

    fireEvent.click(screen.getByTestId("refresh-resource"));

    expect(screen.getByTestId("resource-status").textContent).toContain(
      "refreshing",
    );
    expect(screen.getAllByTestId("resource-data")[0].textContent).toBe(
      previousData,
    );

    await waitForSuccess();
  });
});

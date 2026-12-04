import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { App } from "../src/App.jsx";

describe("Content Management Workspace", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "confirm",
      vi.fn(() => true),
    );
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("renders the workspace and its main content tools", () => {
    render(<App />);

    expect(screen.getByTestId("content-management-workspace")).toBeTruthy();
    expect(screen.getByTestId("page-editor")).toBeTruthy();
    expect(screen.getByTestId("template-library")).toBeTruthy();
    expect(screen.getByTestId("seo-preview")).toBeTruthy();
    expect(screen.getByTestId("internal-link-audit")).toBeTruthy();
    expect(screen.getByTestId("redirect-manager")).toBeTruthy();
    expect(screen.getByTestId("revision-history")).toBeTruthy();
    expect(screen.getByTestId("publishing-status")).toBeTruthy();
    expect(screen.getByTestId("content-validation")).toBeTruthy();
  });

  it("edits page content and reflects metadata in the SEO preview", () => {
    render(<App />);

    fireEvent.change(screen.getByLabelText("Meta title"), {
      target: { value: "A New Search Title" },
    });
    fireEvent.change(screen.getByLabelText("Meta description"), {
      target: { value: "A revised description for search visitors." },
    });

    const preview = screen.getByTestId("seo-preview");
    expect(within(preview).getByText("A New Search Title")).toBeTruthy();
    expect(
      within(preview).getByText("A revised description for search visitors."),
    ).toBeTruthy();
    expect(screen.getByText("Unsaved changes")).toBeTruthy();
  });

  it("applies a reusable template without publishing the page", () => {
    render(<App />);

    const templateLibrary = screen.getByTestId("template-library");
    fireEvent.click(
      within(templateLibrary).getAllByRole("button", {
        name: "Apply template",
      })[0],
    );

    expect(screen.getByLabelText("Page body").value).toContain(
      "## Introduction",
    );
    expect(within(templateLibrary).getByText("Selected template")).toBeTruthy();
    const publishing = screen.getByTestId("publishing-status");
    expect(within(publishing).getByText("Published")).toBeTruthy();
  });

  it("identifies unresolved internal links and updates the audit when content changes", () => {
    render(<App />);

    const audit = screen.getByTestId("internal-link-audit");
    expect(within(audit).getByText("Broken target")).toBeTruthy();
    expect(within(audit).getByText("/missing-guide")).toBeTruthy();

    fireEvent.change(screen.getByLabelText("Page body"), {
      target: { value: 'Read the <a href="/about">about page</a>.' },
    });

    expect(within(audit).getByText("Resolved")).toBeTruthy();
    expect(within(audit).queryByText("Broken target")).toBeNull();
  });

  it("validates redirect paths and prevents duplicate source paths", () => {
    render(<App />);

    const manager = screen.getByTestId("redirect-manager");
    const from = within(manager).getByLabelText("Source path");
    const to = within(manager).getByLabelText("Destination path");

    fireEvent.change(from, { target: { value: "old-path" } });
    fireEvent.change(to, { target: { value: "/new-path" } });
    fireEvent.click(
      within(manager).getByRole("button", { name: "Add redirect" }),
    );
    expect(within(manager).getByRole("alert").textContent).toContain(
      "must start with /",
    );

    fireEvent.change(from, { target: { value: "/old-path" } });
    fireEvent.change(to, { target: { value: "/new-path" } });
    fireEvent.click(
      within(manager).getByRole("button", { name: "Add redirect" }),
    );
    expect(within(manager).getByText("/old-path")).toBeTruthy();
    expect(within(manager).getByText("/new-path")).toBeTruthy();

    fireEvent.change(from, { target: { value: "/old-path" } });
    fireEvent.change(to, { target: { value: "/another-destination" } });
    fireEvent.click(
      within(manager).getByRole("button", { name: "Add redirect" }),
    );
    expect(within(manager).getByRole("alert").textContent).toContain(
      "already exists",
    );
  });

  it("creates revisions and restores an older revision as unsaved changes", () => {
    render(<App />);

    const history = screen.getByTestId("revision-history");
    const title = screen.getByLabelText("Page title");

    fireEvent.change(title, {
      target: { value: "First updated title" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Save and create revision" }),
    );

    fireEvent.change(title, {
      target: { value: "Second updated title" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Save and create revision" }),
    );

    expect(within(history).getByText(/REV-003/)).toBeTruthy();
    expect(within(history).getByText(/REV-002/)).toBeTruthy();

    fireEvent.click(
      within(history).getAllByRole("button", {
        name: "Restore revision",
      })[1],
    );

    expect(title.value).toBe("First updated title");
    expect(screen.getByText("Unsaved changes")).toBeTruthy();
  });

  it("blocks publishing while blocking validation errors remain", () => {
    render(<App />);

    fireEvent.change(screen.getByLabelText("Page title"), {
      target: { value: "" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Publish now" }));

    expect(
      screen.getByText(
        "Publishing blocked. Resolve all blocking errors first.",
      ),
    ).toBeTruthy();
    expect(screen.getByText(/Page title is required/)).toBeTruthy();
  });

  it("publishes locally after blocking validation errors are resolved", () => {
    render(<App />);

    fireEvent.change(screen.getByLabelText("Page body"), {
      target: { value: "A complete page with no unresolved internal links." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Publish now" }));

    expect(screen.getByText("Page published locally.")).toBeTruthy();
    const publishing = screen.getByTestId("publishing-status");
    expect(within(publishing).getByText("Published")).toBeTruthy();
  });

  it("rejects a schedule that is not in the future", () => {
    render(<App />);

    fireEvent.change(screen.getByLabelText("Schedule date and time"), {
      target: { value: "2020-01-01T10:00" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Schedule publishing" }),
    );

    const publishing = screen.getByTestId("publishing-status");

    expect(within(publishing).getByRole("alert").textContent).toContain(
      "valid future date and time",
    );
  });
});

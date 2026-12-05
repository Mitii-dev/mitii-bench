import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "../src/App.jsx";

afterEach(() => {
  cleanup();
});

describe("Diagram Template Library", () => {
  it("renders the predefined templates and their categories", () => {
    render(<App />);

    expect(
      screen.getByRole("heading", { name: "Diagram Template Library" }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("article", { name: "Basic Flowchart template" }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("article", { name: "Service Architecture template" }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("article", { name: "User Onboarding template" }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("article", { name: "Network Topology template" }),
    ).toBeInTheDocument();
  });

  it("searches templates by name and description", async () => {
    const user = userEvent.setup();
    render(<App />);

    const search = screen.getByRole("searchbox", {
      name: "Search templates",
    });

    await user.type(search, "architecture");

    expect(
      screen.getByRole("article", { name: "Service Architecture template" }),
    ).toBeInTheDocument();

    expect(
      screen.queryByRole("article", { name: "Basic Flowchart template" }),
    ).not.toBeInTheDocument();

    await user.clear(search);
    await user.type(search, "gateway");

    expect(
      screen.getByRole("article", { name: "Network Topology template" }),
    ).toBeInTheDocument();
  });

  it("combines category filtering with search", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.selectOptions(
      screen.getByRole("combobox", { name: "Filter by category" }),
      "Architecture",
    );

    await user.type(
      screen.getByRole("searchbox", { name: "Search templates" }),
      "client",
    );

    expect(
      screen.getByRole("article", { name: "Service Architecture template" }),
    ).toBeInTheDocument();

    expect(
      screen.queryByRole("article", { name: "Network Topology template" }),
    ).not.toBeInTheDocument();
  });

  it("shows an empty state when no templates match", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(
      screen.getByRole("searchbox", { name: "Search templates" }),
      "nonexistent diagram",
    );

    expect(screen.getByText("No templates found")).toBeInTheDocument();
  });

  it("creates a template with its diagram content", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: "Create Template" }));

    const dialog = screen.getByRole("dialog", {
      name: "Create a template",
    });

    await user.type(
      within(dialog).getByLabelText("Template name"),
      "Deployment Pipeline",
    );

    await user.type(
      within(dialog).getByLabelText("Description"),
      "A pipeline for deploying an application.",
    );

    await user.selectOptions(
      within(dialog).getByLabelText("Template category"),
      "Process",
    );

    await user.type(
      within(dialog).getByLabelText("Diagram nodes (one per line)"),
      "Build\nTest\nDeploy",
    );

    await user.type(
      within(dialog).getByLabelText("Connections (one per line)"),
      "Build -> Test\nTest -> Deploy",
    );

    await user.click(
      within(dialog).getByRole("button", { name: "Save template" }),
    );

    const createdTemplate = screen.getByRole("article", {
      name: "Deployment Pipeline template",
    });

    expect(createdTemplate).toBeInTheDocument();
    expect(within(createdTemplate).getByText("Process")).toBeInTheDocument();

    expect(screen.getByRole("status")).toHaveTextContent("Deployment Pipeline");
  });

  it("validates that a template contains at least one node", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: "Create Template" }));

    const dialog = screen.getByRole("dialog", {
      name: "Create a template",
    });

    await user.type(
      within(dialog).getByLabelText("Template name"),
      "Empty Diagram",
    );

    await user.click(
      within(dialog).getByRole("button", { name: "Save template" }),
    );

    expect(within(dialog).getByRole("alert")).toHaveTextContent(
      "Add at least one diagram node.",
    );

    expect(
      screen.queryByRole("article", { name: "Empty Diagram template" }),
    ).not.toBeInTheDocument();
  });

  it("previews a template with its nodes and connections", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(
      screen.getByRole("button", { name: "Preview Basic Flowchart" }),
    );

    const dialog = screen.getByRole("dialog", {
      name: "Basic Flowchart",
    });

    expect(within(dialog).getByText("Start")).toBeInTheDocument();
    expect(within(dialog).getByText("Process")).toBeInTheDocument();
    expect(within(dialog).getByText("Start -> Process")).toBeInTheDocument();

    await user.click(
      within(dialog).getByRole("button", { name: "Close preview" }),
    );

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("instantiates a template without modifying the original", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(
      screen.getByRole("button", { name: "Preview Service Architecture" }),
    );

    const preview = screen.getByRole("dialog", {
      name: "Service Architecture",
    });

    await user.click(
      within(preview).getByRole("button", { name: "Use Template" }),
    );

    const original = screen.getByRole("article", {
      name: "Service Architecture template",
    });

    const instance = screen.getByRole("article", {
      name: "Service Architecture copy diagram",
    });

    expect(original).toBeInTheDocument();
    expect(instance).toBeInTheDocument();

    expect(
      within(instance).getByText("Based on Service Architecture"),
    ).toBeInTheDocument();

    expect(screen.getByRole("status")).toHaveTextContent(
      "Service Architecture",
    );
  });

  it("previews an instantiated diagram independently", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(
      screen.getByRole("button", { name: "Preview Network Topology" }),
    );

    await user.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Use Template",
      }),
    );

    await user.click(
      screen.getByRole("button", {
        name: "Preview Network Topology copy",
      }),
    );

    const instancePreview = screen.getByRole("dialog", {
      name: "Network Topology copy",
    });

    expect(within(instancePreview).getByText("Gateway")).toBeInTheDocument();

    expect(
      within(instancePreview).getByText("Gateway -> Server"),
    ).toBeInTheDocument();

    expect(
      within(instancePreview).queryByRole("button", {
        name: "Use Template",
      }),
    ).not.toBeInTheDocument();
  });
});

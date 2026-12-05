import { afterEach, describe, expect, it } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { App } from "../src/App.jsx";

afterEach(() => {
  cleanup();
});

describe("Node Property Inspector", () => {
  it("renders the diagram nodes", () => {
    render(<App />);

    const diagram = screen.getByRole("region", { name: "Diagram graph" });

    expect(
      within(diagram).getByRole("button", { name: /API Gateway/ }),
    ).toBeTruthy();
    expect(
      within(diagram).getByRole("button", { name: /User Database/ }),
    ).toBeTruthy();
    expect(
      within(diagram).getByRole("button", { name: /Event Queue/ }),
    ).toBeTruthy();
  });

  it("loads the selected service node properties", () => {
    render(<App />);

    const inspector = screen.getByRole("region", {
      name: "Node property inspector",
    });

    expect(within(inspector).getByLabelText("Name").value).toBe("API Gateway");
    expect(within(inspector).getByLabelText("Endpoint").value).toBe("/api/v1");
    expect(within(inspector).getByLabelText("Port").value).toBe("8080");
    expect(within(inspector).getByLabelText("Replicas").value).toBe("2");
    expect(
      within(inspector).getByRole("checkbox", { name: "Enabled" }).checked,
    ).toBe(true);
  });

  it("loads the matching schema when a database node is selected", () => {
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: /User Database/ }));

    const inspector = screen.getByRole("region", {
      name: "Node property inspector",
    });

    expect(within(inspector).getByLabelText("Engine").value).toBe("PostgreSQL");
    expect(within(inspector).getByLabelText("Host").value).toBe("db.internal");
    expect(within(inspector).getByLabelText("Port").value).toBe("5432");
    expect(within(inspector).queryByLabelText("Endpoint")).toBeNull();
  });

  it("loads the matching schema when a queue node is selected", () => {
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: /Event Queue/ }));

    const inspector = screen.getByRole("region", {
      name: "Node property inspector",
    });

    expect(within(inspector).getByLabelText("Provider").value).toBe("RabbitMQ");
    expect(within(inspector).getByLabelText("Topic").value).toBe("user-events");
    expect(within(inspector).getByLabelText("Partitions").value).toBe("4");
    expect(
      within(inspector).getByRole("checkbox", { name: "Durable" }).checked,
    ).toBe(true);
  });

  it("updates the diagram when a valid text property changes", () => {
    render(<App />);

    const inspector = screen.getByRole("region", {
      name: "Node property inspector",
    });

    fireEvent.change(within(inspector).getByLabelText("Name"), {
      target: { value: "Public API Gateway" },
    });

    const diagram = screen.getByRole("region", { name: "Diagram graph" });

    expect(
      within(diagram).getByRole("button", { name: /Public API Gateway/ }),
    ).toBeTruthy();
  });

  it("updates the diagram when a valid numeric property changes", () => {
    render(<App />);

    const inspector = screen.getByRole("region", {
      name: "Node property inspector",
    });

    fireEvent.change(within(inspector).getByLabelText("Port"), {
      target: { value: "9090" },
    });

    const diagram = screen.getByRole("region", { name: "Diagram graph" });

    expect(
      within(diagram).getByRole("button", { name: /Port 9090/ }),
    ).toBeTruthy();
  });

  it("rejects a numeric value above the allowed maximum", () => {
    render(<App />);

    const inspector = screen.getByRole("region", {
      name: "Node property inspector",
    });

    fireEvent.change(within(inspector).getByLabelText("Port"), {
      target: { value: "70000" },
    });

    expect(within(inspector).getByLabelText("Port").value).toBe("70000");
    expect(within(inspector).getByRole("alert").textContent).toMatch(/65535/);

    const diagram = screen.getByRole("region", { name: "Diagram graph" });

    expect(
      within(diagram).getByRole("button", { name: /Port 8080/ }),
    ).toBeTruthy();
  });

  it("rejects a value below the allowed numeric minimum", () => {
    render(<App />);

    const inspector = screen.getByRole("region", {
      name: "Node property inspector",
    });

    fireEvent.change(within(inspector).getByLabelText("Replicas"), {
      target: { value: "0" },
    });

    expect(within(inspector).getByRole("alert").textContent).toMatch(
      /at least 1/,
    );
    expect(within(inspector).getByLabelText("Replicas").value).toBe("0");
  });

  it("validates required text properties", () => {
    render(<App />);

    const inspector = screen.getByRole("region", {
      name: "Node property inspector",
    });

    fireEvent.change(within(inspector).getByLabelText("Name"), {
      target: { value: "" },
    });

    expect(within(inspector).getByRole("alert").textContent).toBe(
      "Name is required.",
    );

    const diagram = screen.getByRole("region", { name: "Diagram graph" });

    expect(
      within(diagram).getByRole("button", { name: /API Gateway/ }),
    ).toBeTruthy();
  });

  it("updates select and checkbox properties", () => {
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: /User Database/ }));

    const inspector = screen.getByRole("region", {
      name: "Node property inspector",
    });

    fireEvent.change(within(inspector).getByLabelText("Engine"), {
      target: { value: "MySQL" },
    });

    expect(
      within(screen.getByRole("region", { name: "Diagram graph" })).getByRole(
        "button",
        { name: /MySQL/ },
      ),
    ).toBeTruthy();

    fireEvent.click(
      within(inspector).getByRole("checkbox", { name: "Read only" }),
    );

    expect(
      within(inspector).getByRole("checkbox", { name: "Read only" }).checked,
    ).toBe(true);
  });

  it("preserves each node's properties when switching between nodes", () => {
    render(<App />);

    const inspector = screen.getByRole("region", {
      name: "Node property inspector",
    });

    fireEvent.change(within(inspector).getByLabelText("Name"), {
      target: { value: "Updated Gateway" },
    });

    fireEvent.click(screen.getByRole("button", { name: /User Database/ }));
    fireEvent.click(screen.getByRole("button", { name: /Updated Gateway/ }));

    expect(within(inspector).getByLabelText("Name").value).toBe(
      "Updated Gateway",
    );
    expect(within(inspector).getByLabelText("Port").value).toBe("8080");
  });
});

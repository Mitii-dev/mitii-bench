import { describe, it, expect } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "../src/App.jsx";

describe("Schema-driven form", () => {
  it("renders fields and controls from the configuration", () => {
    render(<App />);

    expect(
      screen.getByRole("heading", {
        name: "User Registration",
      }),
    ).toBeInTheDocument();

    expect(screen.getByTestId("generated-form")).toBeInTheDocument();

    expect(screen.getByTestId("input-fullName")).toHaveAttribute(
      "type",
      "text",
    );
    expect(screen.getByTestId("input-email")).toHaveAttribute("type", "email");
    expect(screen.getByTestId("input-age")).toHaveAttribute("type", "number");

    expect(screen.getByTestId("input-role").tagName).toBe("SELECT");

    const roleSelect = screen.getByTestId("input-role");
    expect(
      within(roleSelect).getByRole("option", {
        name: "Developer",
      }),
    ).toBeInTheDocument();
  });

  it("applies required validation to configured fields", () => {
    render(<App />);

    expect(screen.getByTestId("input-fullName")).toBeRequired();
    expect(screen.getByTestId("input-email")).toBeRequired();
    expect(screen.getByTestId("input-role")).toBeRequired();
    expect(screen.getByTestId("input-age")).not.toBeRequired();
  });

  it("allows users to fill and submit the form", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByTestId("input-fullName"), "Alex Smith");
    await user.type(screen.getByTestId("input-email"), "alex@example.com");
    await user.type(screen.getByTestId("input-age"), "28");
    await user.selectOptions(screen.getByTestId("input-role"), "Developer");

    await user.click(screen.getByTestId("submit-button"));

    const result = await screen.findByTestId("submission-result");

    expect(result).toHaveTextContent("Alex Smith");
    expect(result).toHaveTextContent("alex@example.com");
    expect(result).toHaveTextContent("28");
    expect(result).toHaveTextContent("Developer");
  });
});

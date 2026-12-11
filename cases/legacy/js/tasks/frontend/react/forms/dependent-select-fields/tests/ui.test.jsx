import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "../src/App.jsx";

describe("dependent-select-fields", () => {
  afterEach(() => cleanup());

  it("updates state options when the country changes", async () => {
    const user = userEvent.setup();

    render(<App />);

    const countrySelect = screen.getByLabelText("Country");
    const stateSelect = screen.getByLabelText("State");

    expect(stateSelect).toBeDisabled();

    await user.selectOptions(countrySelect, "India");

    expect(stateSelect).toBeEnabled();

    let stateOptions = within(stateSelect);

    expect(
      stateOptions.getByRole("option", { name: "Karnataka" }),
    ).toBeInTheDocument();
    expect(
      stateOptions.getByRole("option", { name: "Maharashtra" }),
    ).toBeInTheDocument();

    await user.selectOptions(stateSelect, "Karnataka");

    expect(stateSelect).toHaveValue("Karnataka");

    await user.selectOptions(countrySelect, "USA");

    expect(stateSelect).toHaveValue("");

    stateOptions = within(stateSelect);

    expect(
      stateOptions.getByRole("option", { name: "California" }),
    ).toBeInTheDocument();
    expect(
      stateOptions.getByRole("option", { name: "Texas" }),
    ).toBeInTheDocument();

    expect(
      stateOptions.queryByRole("option", { name: "Karnataka" }),
    ).not.toBeInTheDocument();
    expect(
      stateOptions.queryByRole("option", { name: "Maharashtra" }),
    ).not.toBeInTheDocument();
  });
});

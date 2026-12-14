import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen, fireEvent } from "@testing-library/react";
import Page from "../app/page.jsx";

afterEach(cleanup);

describe("accessible progress indicator", () => {
  it("exposes a progressbar with a numeric current value", () => {
    render(<Page />);

    const progressbar = screen.getByRole("progressbar");

    expect(progressbar).toBeInTheDocument();

    const value = progressbar.getAttribute("aria-valuenow");

    expect(value).not.toBeNull();
    expect(Number(value)).not.toBeNaN();
  });

  it("keeps aria-valuenow synchronized with progress changes", () => {
    render(<Page />);

    const slider = screen.getByRole("slider");
    const progressbar = screen.getByRole("progressbar");

    fireEvent.change(slider, {
      target: { value: "60" },
    });

    expect(progressbar.getAttribute("aria-valuenow")).toBe(slider.value);

    fireEvent.change(slider, {
      target: { value: "90" },
    });

    expect(progressbar.getAttribute("aria-valuenow")).toBe(slider.value);
  });
});

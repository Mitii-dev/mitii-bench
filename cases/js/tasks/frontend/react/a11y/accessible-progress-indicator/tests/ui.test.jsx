import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen, fireEvent } from "@testing-library/react";
import { App } from "../src/App.jsx";

afterEach(cleanup);

describe("accessible progress indicator", () => {
  it("exposes the progress indicator with the correct role and initial value", () => {
    render(<App />);

    const progressbar = screen.getByRole("progressbar");

    expect(progressbar).toBeInTheDocument();
    expect(Number(progressbar.getAttribute("aria-valuenow"))).toBe(25);
  });

  it("updates aria-valuenow when the progress value changes", () => {
    render(<App />);

    const slider = screen.getByRole("slider", { name: /progress/i });
    const progressbar = screen.getByRole("progressbar");

    fireEvent.change(slider, { target: { value: "60" } });

    expect(progressbar.getAttribute("aria-valuenow")).toBe("60");

    fireEvent.change(slider, { target: { value: "90" } });

    expect(progressbar.getAttribute("aria-valuenow")).toBe("90");
  });
});

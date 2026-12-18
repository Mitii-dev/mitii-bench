import { afterEach, describe, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import * as AppModule from "../src/App.jsx";

const Carousel = AppModule.App ?? AppModule.default;

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("Accessible Carousel automatic rotation", () => {
  it("automatically advances, pauses, and resumes rotation", () => {
    expect(Carousel).toBeTypeOf("function");

    vi.useFakeTimers();
    render(<Carousel />);

    expect(screen.getByRole("group", { name: "Slide 1 of 3" })).toBeTruthy();

    act(() => {
      vi.advanceTimersByTime(3000);
    });

    expect(screen.getByRole("group", { name: "Slide 2 of 3" })).toBeTruthy();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Pause automatic slide rotation",
      }),
    );

    expect(
      screen.getByRole("button", {
        name: "Resume automatic slide rotation",
      }),
    ).toBeTruthy();

    act(() => {
      vi.advanceTimersByTime(9000);
    });

    expect(screen.getByRole("group", { name: "Slide 2 of 3" })).toBeTruthy();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Resume automatic slide rotation",
      }),
    );

    expect(
      screen.getByRole("button", {
        name: "Pause automatic slide rotation",
      }),
    ).toBeTruthy();

    act(() => {
      vi.advanceTimersByTime(3000);
    });

    expect(screen.getByRole("group", { name: "Slide 3 of 3" })).toBeTruthy();
  });
});

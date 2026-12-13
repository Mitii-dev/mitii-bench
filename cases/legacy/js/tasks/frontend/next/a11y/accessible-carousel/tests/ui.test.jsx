// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import Page from "../app/page.jsx";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("Accessible Carousel automatic rotation", () => {
  it("automatically advances, pauses, resumes, and wraps around", async () => {
    vi.useFakeTimers();

    render(<Page />);

    expect(screen.getByRole("group", { name: "Slide 1 of 3" })).toBeTruthy();

    await act(async () => {
      await vi.advanceTimersToNextTimerAsync();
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

    await act(async () => {
      await vi.advanceTimersToNextTimerAsync();
    });

    expect(screen.getByRole("group", { name: "Slide 2 of 3" })).toBeTruthy();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Resume automatic slide rotation",
      }),
    );

    await act(async () => {
      await vi.advanceTimersToNextTimerAsync();
    });

    expect(screen.getByRole("group", { name: "Slide 3 of 3" })).toBeTruthy();

    await act(async () => {
      await vi.advanceTimersToNextTimerAsync();
    });

    expect(screen.getByRole("group", { name: "Slide 1 of 3" })).toBeTruthy();
  });
});

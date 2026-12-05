import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "../src/App.jsx";

if (!window.PointerEvent) {
  class TestPointerEvent extends MouseEvent {
    constructor(type, init = {}) {
      super(type, init);
      this.pointerId = init.pointerId ?? 1;
      this.pointerType = init.pointerType ?? "mouse";
    }
  }

  window.PointerEvent = TestPointerEvent;
  globalThis.PointerEvent = TestPointerEvent;
}

afterEach(() => {
  cleanup();
  document.body.style.overflow = "";
});

describe("gesture-media-viewer", () => {
  it("renders the gallery and its media items", () => {
    render(<App />);

    expect(screen.getByTestId("gesture-media-viewer")).toBeInTheDocument();
    expect(screen.getByTestId("media-gallery")).toBeInTheDocument();
    expect(screen.getByTestId("media-item-0")).toBeInTheDocument();
    expect(screen.getByTestId("media-item-3")).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("opens an image and closes the viewer", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByTestId("media-item-0"));

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByTestId("viewer-media")).toHaveAttribute(
      "alt",
      "Mountain landscape beneath an open sky",
    );

    await user.click(screen.getByTestId("close-viewer"));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("opens a video with native controls", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByTestId("media-item-3"));

    const video = screen.getByTestId("viewer-media");
    expect(video.tagName).toBe("VIDEO");
    expect(video).toHaveAttribute("controls");
  });

  it("zooms in, zooms out, and resets the view", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByTestId("media-item-0"));
    expect(screen.getByTestId("zoom-level")).toHaveTextContent("100%");

    await user.click(screen.getByTestId("zoom-in"));
    expect(screen.getByTestId("zoom-level")).toHaveTextContent("125%");

    await user.click(screen.getByTestId("zoom-out"));
    expect(screen.getByTestId("zoom-level")).toHaveTextContent("100%");

    await user.click(screen.getByTestId("zoom-in"));
    await user.click(screen.getByTestId("reset-view"));
    expect(screen.getByTestId("zoom-level")).toHaveTextContent("100%");
  });

  it("navigates between media and wraps around", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByTestId("media-item-0"));
    await user.click(screen.getByTestId("next-media"));

    expect(screen.getByRole("dialog")).toHaveAccessibleName(
      "Ocean coast viewer",
    );

    await user.click(screen.getByTestId("previous-media"));
    expect(screen.getByRole("dialog")).toHaveAccessibleName(
      "Mountain landscape viewer",
    );

    await user.click(screen.getByTestId("previous-media"));
    expect(screen.getByRole("dialog")).toHaveAccessibleName(
      "Nature video viewer",
    );
  });

  it("supports keyboard navigation, zoom, reset, and close", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByTestId("media-item-0"));
    await user.keyboard("{ArrowRight}");

    expect(screen.getByRole("dialog")).toHaveAccessibleName(
      "Ocean coast viewer",
    );

    await user.keyboard("+");
    expect(screen.getByTestId("zoom-level")).toHaveTextContent("125%");

    await user.keyboard("0");
    expect(screen.getByTestId("zoom-level")).toHaveTextContent("100%");

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("locks body scrolling while open and restores it on close", async () => {
    const user = userEvent.setup();
    document.body.style.overflow = "auto";

    render(<App />);
    await user.click(screen.getByTestId("media-item-0"));

    expect(document.body.style.overflow).toBe("hidden");

    await user.click(screen.getByTestId("close-viewer"));
    expect(document.body.style.overflow).toBe("auto");
  });

  it("supports wheel zoom and clamps the maximum scale", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByTestId("media-item-0"));

    const stage = screen.getByTestId("media-stage");

    for (let i = 0; i < 20; i += 1) {
      fireEvent.wheel(stage, { deltaY: -100 });
    }

    expect(screen.getByTestId("zoom-level")).toHaveTextContent("400%");
  });

  it("navigates on a horizontal swipe when not zoomed", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByTestId("media-item-0"));

    const stage = screen.getByTestId("media-stage");

    fireEvent.pointerDown(stage, {
      pointerId: 1,
      pointerType: "touch",
      clientX: 240,
      clientY: 120,
      button: 0,
    });
    fireEvent.pointerMove(stage, {
      pointerId: 1,
      pointerType: "touch",
      clientX: 130,
      clientY: 122,
    });
    fireEvent.pointerUp(stage, {
      pointerId: 1,
      pointerType: "touch",
      clientX: 130,
      clientY: 122,
    });

    expect(screen.getByRole("dialog")).toHaveAccessibleName(
      "Ocean coast viewer",
    );
  });

  it("does not navigate on a vertical swipe", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByTestId("media-item-0"));

    const stage = screen.getByTestId("media-stage");

    fireEvent.pointerDown(stage, {
      pointerId: 1,
      pointerType: "touch",
      clientX: 150,
      clientY: 100,
      button: 0,
    });
    fireEvent.pointerMove(stage, {
      pointerId: 1,
      pointerType: "touch",
      clientX: 155,
      clientY: 220,
    });
    fireEvent.pointerUp(stage, {
      pointerId: 1,
      pointerType: "touch",
      clientX: 155,
      clientY: 220,
    });

    expect(screen.getByRole("dialog")).toHaveAccessibleName(
      "Mountain landscape viewer",
    );
  });
});

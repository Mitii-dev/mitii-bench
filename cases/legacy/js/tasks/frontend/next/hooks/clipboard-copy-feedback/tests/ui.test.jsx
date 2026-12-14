import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Page from "../app/page.jsx";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("clipboard-copy-feedback", () => {
  it("copies the displayed text and shows success feedback", async () => {
    const user = userEvent.setup();

    const writeText = vi
      .spyOn(navigator.clipboard, "writeText")
      .mockResolvedValue(undefined);

    render(<Page />);

    const displayedText = screen.getByText("Hello, Mitii Bench!");

    await user.click(screen.getByRole("button", { name: "Copy" }));

    expect(writeText).toHaveBeenCalledWith(displayedText.textContent);

    await waitFor(() => {
      expect(screen.getByRole("status")).toHaveTextContent(
        "Text copied successfully!",
      );
    });
  });
});

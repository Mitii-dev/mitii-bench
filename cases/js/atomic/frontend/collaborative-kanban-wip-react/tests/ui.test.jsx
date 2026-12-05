import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { App } from "../src/App.jsx";

function moveCard(cardId, targetColumnId) {
  fireEvent.click(
    screen.getByTestId(`move-card-${cardId}-to-${targetColumnId}`),
  );
}

describe("Collaborative Kanban WIP Limits", () => {
  it("renders all columns with their WIP counts and limits", () => {
    render(<App />);

    expect(screen.getByTestId("kanban-board")).not.toBeNull();

    expect(screen.getByTestId("wip-count-todo").textContent).toBe("3");
    expect(screen.getByTestId("wip-limit-todo").textContent).toBe("5");

    expect(screen.getByTestId("wip-count-in-progress").textContent).toBe("1");
    expect(screen.getByTestId("wip-limit-in-progress").textContent).toBe("2");

    expect(screen.getByTestId("wip-count-review").textContent).toBe("1");
    expect(screen.getByTestId("wip-limit-review").textContent).toBe("2");

    expect(screen.getByTestId("wip-count-done").textContent).toBe("1");
    expect(screen.getByTestId("wip-limit-done").textContent).toBe("5");
  });

  it("moves a card and updates both source and destination counts", () => {
    render(<App />);

    moveCard("card-1", "in-progress");

    expect(
      screen
        .getByTestId("card-card-1")
        .closest('[data-testid="kanban-column-in-progress"]'),
    ).not.toBeNull();

    expect(screen.getByTestId("wip-count-todo").textContent).toBe("2");
    expect(screen.getByTestId("wip-count-in-progress").textContent).toBe("2");
    expect(screen.getByTestId("move-feedback").textContent).toContain(
      "moved to In Progress",
    );
  });

  it("rejects a move when the destination has reached its WIP limit", () => {
    render(<App />);

    moveCard("card-1", "in-progress");

    expect(screen.getByTestId("wip-count-in-progress").textContent).toBe("2");

    moveCard("card-2", "in-progress");

    expect(screen.getByTestId("wip-count-todo").textContent).toBe("2");
    expect(screen.getByTestId("wip-count-in-progress").textContent).toBe("2");
    expect(
      screen
        .getByTestId("card-card-2")
        .closest('[data-testid="kanban-column-todo"]'),
    ).not.toBeNull();

    expect(screen.getByTestId("move-feedback").textContent).toContain(
      "at its WIP limit",
    );
  });

  it("allows a move out of a full column and frees its WIP slot", () => {
    render(<App />);

    moveCard("card-1", "in-progress");

    expect(screen.getByTestId("wip-count-in-progress").textContent).toBe("2");

    moveCard("card-4", "review");

    expect(screen.getByTestId("wip-count-in-progress").textContent).toBe("1");
    expect(screen.getByTestId("wip-count-review").textContent).toBe("2");
  });

  it("does not allow a card to be moved to its current column", () => {
    render(<App />);

    expect(screen.queryByTestId("move-card-card-1-to-todo")).toBeNull();
  });

  it("prevents two competing moves from exceeding the destination WIP limit", () => {
    render(<App />);

    const firstMove = screen.getByTestId("move-card-card-1-to-in-progress");
    const secondMove = screen.getByTestId("move-card-card-2-to-in-progress");

    // Both requests are dispatched in one React batch.
    act(() => {
      fireEvent.click(firstMove);
      fireEvent.click(secondMove);
    });

    expect(screen.getByTestId("wip-count-in-progress").textContent).toBe("2");
    expect(screen.getByTestId("wip-count-todo").textContent).toBe("2");

    const firstCard = screen.getByTestId("card-card-1");
    const secondCard = screen.getByTestId("card-card-2");

    expect(
      firstCard.closest('[data-testid="kanban-column-in-progress"]'),
    ).not.toBeNull();

    expect(
      secondCard.closest('[data-testid="kanban-column-todo"]'),
    ).not.toBeNull();
  });

  it("rejects a stale competing move for a card that has already moved", () => {
    render(<App />);

    const moveToProgress = screen.getByTestId(
      "move-card-card-1-to-in-progress",
    );
    const staleMoveToDone = screen.getByTestId("move-card-card-1-to-done");

    act(() => {
      fireEvent.click(moveToProgress);
      fireEvent.click(staleMoveToDone);
    });

    expect(screen.getByTestId("wip-count-in-progress").textContent).toBe("2");
    expect(screen.getByTestId("wip-count-done").textContent).toBe("1");

    expect(
      screen
        .getByTestId("card-card-1")
        .closest('[data-testid="kanban-column-in-progress"]'),
    ).not.toBeNull();
  });

  it("keeps every card in exactly one column after successful moves", () => {
    render(<App />);

    moveCard("card-1", "done");
    moveCard("card-2", "review");
    moveCard("card-3", "in-progress");

    for (const cardId of [
      "card-1",
      "card-2",
      "card-3",
      "card-4",
      "card-5",
      "card-6",
    ]) {
      const matches = screen.getAllByTestId(`card-${cardId}`);

      expect(matches).toHaveLength(1);
    }
  });
});

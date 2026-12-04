import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { App } from "../src/App.jsx";

function createPoll(question = "Which feature should we build?") {
  fireEvent.change(screen.getByTestId("poll-question-input"), {
    target: { value: question },
  });

  fireEvent.change(screen.getByTestId("poll-options-input"), {
    target: { value: "Dashboard\nReports\nNotifications" },
  });

  fireEvent.click(screen.getByTestId("create-poll"));
}

function vote(optionIndex = 0) {
  fireEvent.click(screen.getByTestId(`vote-option-${optionIndex}`));
  fireEvent.click(screen.getByTestId("submit-vote"));
}

function selectParticipant(participantId) {
  fireEvent.change(screen.getByTestId("participant-selector"), {
    target: { value: participantId },
  });
}

describe("Live Audience Polling", () => {
  it("renders the poll creation form and an empty poll list", () => {
    render(<App />);

    expect(screen.getByTestId("create-poll-form")).not.toBeNull();
    expect(screen.getByTestId("poll-list").textContent).toContain(
      "No polls created yet.",
    );
    expect(screen.queryByTestId("poll-results")).toBeNull();
  });

  it("validates poll questions and answer options", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("poll-options-input"), {
      target: { value: "Only one option" },
    });
    fireEvent.click(screen.getByTestId("create-poll"));

    expect(screen.getByTestId("poll-error").textContent).toContain(
      "Enter a poll question.",
    );

    fireEvent.change(screen.getByTestId("poll-question-input"), {
      target: { value: "Choose one" },
    });
    fireEvent.click(screen.getByTestId("create-poll"));

    expect(screen.getByTestId("poll-error").textContent).toContain(
      "at least two",
    );
    expect(screen.queryByTestId("poll-tab-poll-1")).toBeNull();
  });

  it("creates and selects a poll", () => {
    render(<App />);

    createPoll();

    expect(screen.getByTestId("poll-tab-poll-1")).not.toBeNull();
    expect(screen.getByTestId("active-poll-question").textContent).toBe(
      "Which feature should we build?",
    );
    expect(screen.getByTestId("poll-status").textContent).toBe("OPEN");
  });

  it("updates aggregate counts and percentages after each vote", () => {
    render(<App />);
    createPoll();

    vote(0);

    expect(screen.getByTestId("result-count-0").textContent).toBe("1");
    expect(screen.getByTestId("result-percentage-0").textContent).toBe("100%");

    selectParticipant("noah");
    vote(1);

    expect(screen.getByTestId("result-count-0").textContent).toBe("1");
    expect(screen.getByTestId("result-count-1").textContent).toBe("1");
    expect(screen.getByTestId("result-percentage-0").textContent).toBe("50%");
    expect(screen.getByTestId("result-percentage-1").textContent).toBe("50%");
  });

  it("prevents the same participant from voting more than once in a poll", () => {
    render(<App />);
    createPoll();

    vote(0);
    selectParticipant("noah");
    vote(1);
    selectParticipant("ava");

    expect(screen.getByTestId("submit-vote").disabled).toBe(true);
    expect(screen.getByTestId("result-count-0").textContent).toBe("1");
    expect(screen.getByTestId("result-count-1").textContent).toBe("1");
    expect(screen.getByText(/Ava has already voted/i)).not.toBeNull();
  });

  it("keeps votes independent across multiple polls", () => {
    render(<App />);

    createPoll("First question");
    vote(0);

    createPoll("Second question");

    expect(screen.getByTestId("active-poll-question").textContent).toBe(
      "Second question",
    );

    vote(1);

    expect(screen.getByTestId("result-count-0").textContent).toBe("0");
    expect(screen.getByTestId("result-count-1").textContent).toBe("1");

    fireEvent.click(screen.getByTestId("poll-tab-poll-1"));

    expect(screen.getByTestId("result-count-0").textContent).toBe("1");
    expect(screen.getByTestId("result-count-1").textContent).toBe("0");
    expect(screen.getByTestId("submit-vote").disabled).toBe(true);
  });

  it("allows a participant to vote independently in different polls", () => {
    render(<App />);

    createPoll("First question");
    vote(0);

    createPoll("Second question");

    expect(screen.getByTestId("submit-vote").disabled).toBe(true);

    fireEvent.click(screen.getByTestId("vote-option-1"));

    expect(screen.getByTestId("submit-vote").disabled).toBe(false);

    fireEvent.click(screen.getByTestId("submit-vote"));

    expect(screen.getByTestId("result-count-1").textContent).toBe("1");
  });

  it("closes a poll and prevents further voting", () => {
    render(<App />);
    createPoll();

    fireEvent.click(screen.getByTestId("close-poll"));

    expect(screen.getByTestId("poll-status").textContent).toBe("CLOSED");
    expect(screen.queryByTestId("close-poll")).toBeNull();
    expect(screen.getByTestId("submit-vote").disabled).toBe(true);
    expect(screen.getByTestId("result-count-0").textContent).toBe("0");
  });
});

import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { App } from "../src/App.jsx";

describe("Media Transcoding Job Console", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    cleanup();
    vi.clearAllTimers();
    vi.useRealTimers();
  });

  const addJob = (name, shouldFail = false) => {
    fireEvent.change(screen.getByTestId("media-name"), {
      target: { value: name },
    });

    if (shouldFail) {
      fireEvent.click(screen.getByTestId("simulate-failure"));
    }

    fireEvent.click(screen.getByTestId("add-job"));
  };

  const startQueue = () => {
    fireEvent.click(screen.getByTestId("start-queue"));
  };

  const advanceJob = async (milliseconds = 1200) => {
    await act(async () => {
      vi.advanceTimersByTime(milliseconds);
    });
  };

  it("renders the console and initial counters", () => {
    render(<App />);

    expect(screen.getByTestId("transcode-console")).toBeInTheDocument();
    expect(screen.getByTestId("queue-count")).toHaveTextContent("0");
    expect(screen.getByTestId("running-count")).toHaveTextContent("0");
    expect(screen.getByTestId("completed-count")).toHaveTextContent("0");
    expect(screen.getByTestId("failed-count")).toHaveTextContent("0");
  });

  it("rejects an empty filename", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("add-job"));

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Enter a media filename",
    );
    expect(screen.getByTestId("queue-count")).toHaveTextContent("0");
  });

  it("adds a job with its selected output preset", () => {
    render(<App />);

    addJob("interview.mov");

    expect(screen.getByText("interview.mov")).toBeInTheDocument();
    expect(
      within(screen.getByTestId("job-list")).getByText("MP4 - 1080p"),
    ).toBeInTheDocument();
    expect(screen.getByTestId("queue-count")).toHaveTextContent("1");
  });

  it("does not start jobs until Start Queue is clicked", () => {
    render(<App />);

    addJob("clip-a.mov");

    expect(screen.getByTestId("running-count")).toHaveTextContent("0");
    expect(screen.getByTestId("queue-count")).toHaveTextContent("1");
  });

  it("respects the configured concurrency limit", async () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("concurrency-limit"), {
      target: { value: "1" },
    });

    addJob("clip-a.mov");
    addJob("clip-b.mov");

    startQueue();

    expect(screen.getByTestId("running-count")).toHaveTextContent("1");
    expect(screen.getByTestId("queue-count")).toHaveTextContent("1");

    await advanceJob();

    expect(screen.getByTestId("completed-count")).toHaveTextContent("1");
    expect(screen.getByTestId("running-count")).toHaveTextContent("1");
  });

  it("completes a successful job and updates its progress", async () => {
    render(<App />);

    addJob("success.mov");
    startQueue();

    expect(screen.getByTestId("running-count")).toHaveTextContent("1");

    await advanceJob();

    expect(screen.getByTestId("completed-count")).toHaveTextContent("1");
    expect(screen.getByTestId("running-count")).toHaveTextContent("0");

    const job = screen.getByTestId("job-item");
    expect(within(job).getByTestId("job-status")).toHaveTextContent(
      "Completed",
    );
    expect(within(job).getByTestId("job-progress")).toHaveAttribute(
      "aria-valuenow",
      "100",
    );
  });

  it("automatically retries a simulated first-attempt failure", async () => {
    render(<App />);

    addJob("retry-me.mov", true);
    startQueue();

    await advanceJob();

    expect(screen.getByTestId("queue-count")).toHaveTextContent("0");
    expect(screen.getByTestId("running-count")).toHaveTextContent("1");

    const job = screen.getByTestId("job-item");
    expect(within(job).getByTestId("job-attempts")).toHaveTextContent(
      "Retries 1",
    );

    await advanceJob();

    expect(screen.getByTestId("completed-count")).toHaveTextContent("1");
  });

  it("marks a simulated failure as failed when retries are disabled", async () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("max-retries"), {
      target: { value: "0" },
    });

    addJob("failed.mov", true);
    startQueue();

    await advanceJob();

    expect(screen.getByTestId("failed-count")).toHaveTextContent("1");
    expect(screen.getByTestId("completed-count")).toHaveTextContent("0");

    expect(screen.getByTestId("retry-job")).toBeInTheDocument();
  });

  it("allows a failed job to be manually retried", async () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("max-retries"), {
      target: { value: "0" },
    });

    addJob("manual-retry.mov", true);
    startQueue();

    await advanceJob();

    expect(screen.getByTestId("failed-count")).toHaveTextContent("1");

    fireEvent.click(screen.getByTestId("retry-job"));

    expect(screen.getByTestId("queue-count")).toHaveTextContent("1");
    expect(screen.getByTestId("failed-count")).toHaveTextContent("0");

    startQueue();
    await advanceJob();

    expect(screen.getByTestId("completed-count")).toHaveTextContent("1");
    expect(screen.getByTestId("failed-count")).toHaveTextContent("0");
  });

  it("clears completed jobs without removing failed jobs", async () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("max-retries"), {
      target: { value: "0" },
    });

    addJob("success.mov");
    addJob("failure.mov", true);
    startQueue();

    await advanceJob();
    await advanceJob();

    expect(screen.getByTestId("completed-count")).toHaveTextContent("1");
    expect(screen.getByTestId("failed-count")).toHaveTextContent("1");

    fireEvent.click(screen.getByTestId("clear-completed"));

    expect(screen.getByTestId("completed-count")).toHaveTextContent("0");
    expect(screen.getByTestId("failed-count")).toHaveTextContent("1");
    expect(screen.getByText("failure.mov")).toBeInTheDocument();
    expect(screen.queryByText("success.mov")).not.toBeInTheDocument();
  });

  it("starts the next queued job when an execution slot becomes available", async () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("concurrency-limit"), {
      target: { value: "1" },
    });

    addJob("first.mov");
    addJob("second.mov");

    startQueue();
    await advanceJob();

    expect(screen.getByTestId("completed-count")).toHaveTextContent("1");
    expect(screen.getByTestId("failed-count")).toHaveTextContent("0");
  });
});

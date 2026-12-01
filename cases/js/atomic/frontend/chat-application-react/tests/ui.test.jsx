import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { App } from "../src/App.jsx";

describe("Chat Application", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("renders conversations and a windowed message history", () => {
    render(<App />);

    expect(screen.getByTestId("chat-application")).toBeTruthy();
    expect(screen.getByTestId("conversation-list")).toBeTruthy();
    expect(screen.getByTestId("active-conversation")).toBeTruthy();
    expect(screen.getByTestId("message-list")).toBeTruthy();

    expect(screen.getAllByTestId("conversation-item").length).toBeGreaterThan(
      1,
    );

    const renderedMessages = screen.getAllByTestId("message-item");
    expect(renderedMessages.length).toBeLessThan(45);
    expect(renderedMessages.length).toBeGreaterThan(0);
  });

  it("shows unread counts for conversations with unread messages", () => {
    render(<App />);

    expect(
      screen.getAllByTestId("conversation-unread-count").length,
    ).toBeGreaterThan(0);
  });

  it("sends a message optimistically and persists it", async () => {
    render(<App />);

    const input = screen.getByTestId("message-input");
    fireEvent.change(input, { target: { value: "Hello from the test" } });
    fireEvent.click(screen.getByTestId("send-message"));

    expect(input.value).toBe("");

    const message = await within(screen.getByTestId("message-list")).findByText(
      "Hello from the test",
    );

    expect(message).toBeTruthy();

    const stored = JSON.parse(
      localStorage.getItem("mitii-chat-application-v1"),
    );
    expect(
      stored.messages.general.some(
        (message) => message.text === "Hello from the test",
      ),
    ).toBe(true);
  });

  it("does not send an empty message", () => {
    render(<App />);

    const sendButton = screen.getByTestId("send-message");
    expect(sendButton.disabled).toBe(true);

    fireEvent.click(sendButton);

    const stored = JSON.parse(
      localStorage.getItem("mitii-chat-application-v1"),
    );
    expect(stored.messages.general.some((message) => message.text === "")).toBe(
      false,
    );
  });

  it("opens a thread and sends a reply to the selected parent message", async () => {
    render(<App />);

    fireEvent.click(screen.getAllByTestId("open-thread")[0]);

    expect(screen.getByTestId("thread-panel")).toBeTruthy();

    const replyInput = screen.getByTestId("thread-reply-input");
    fireEvent.change(replyInput, {
      target: { value: "This is a threaded reply" },
    });
    fireEvent.click(screen.getByTestId("send-thread-reply"));

    await waitFor(() => {
      expect(
        within(screen.getByTestId("thread-panel")).getByText(
          "This is a threaded reply",
        ),
      ).toBeTruthy();
    });

    const stored = JSON.parse(
      localStorage.getItem("mitii-chat-application-v1"),
    );
    expect(
      stored.messages.general.some(
        (message) =>
          message.text === "This is a threaded reply" &&
          message.parentId !== null,
      ),
    ).toBe(true);
  });

  it("selects a file and allows removing it before sending", () => {
    render(<App />);

    const file = new File(["sample"], "brief.pdf", {
      type: "application/pdf",
    });

    fireEvent.change(screen.getByTestId("attachment-input"), {
      target: { files: [file] },
    });

    expect(screen.getByTestId("attachment-list").textContent).toContain(
      "brief.pdf",
    );

    fireEvent.click(screen.getByRole("button", { name: "Remove brief.pdf" }));

    expect(screen.queryByTestId("attachment-list")).toBeNull();
  });

  it("retains failed messages and retries them after reconnecting", async () => {
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: "Simulate offline" }));

    const input = screen.getByTestId("message-input");
    fireEvent.change(input, { target: { value: "Retry this message" } });
    fireEvent.click(screen.getByTestId("send-message"));

    const message = await within(screen.getByTestId("message-list")).findByText(
      "Retry this message",
    );
    const messageRow = message.closest('[data-testid="message-item"]');

    expect(within(messageRow).getByText("Failed")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Go online" }));
    fireEvent.click(within(messageRow).getByTestId("retry-message"));

    await waitFor(() => {
      expect(within(messageRow).getByText("Delivered")).toBeTruthy();
    });

    const stored = JSON.parse(
      localStorage.getItem("mitii-chat-application-v1"),
    );
    expect(
      stored.messages.general.filter(
        (item) => item.text === "Retry this message",
      ).length,
    ).toBe(1);
  });

  it("switches between conversations", () => {
    render(<App />);

    const designConversation = screen
      .getAllByTestId("conversation-item")
      .find((item) => item.textContent.includes("Design Discussion"));

    expect(designConversation).toBeTruthy();
    fireEvent.click(designConversation);

    expect(screen.getByTestId("active-conversation").textContent).toContain(
      "Design Discussion",
    );
  });
});

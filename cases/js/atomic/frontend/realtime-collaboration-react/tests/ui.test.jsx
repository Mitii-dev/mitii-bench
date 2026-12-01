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

class MockBroadcastChannel {
  static instances = [];

  constructor(name) {
    this.name = name;
    this.listeners = {};
    this.sentMessages = [];
    this.closed = false;
    MockBroadcastChannel.instances.push(this);
  }

  addEventListener(type, callback) {
    this.listeners[type] ??= [];
    this.listeners[type].push(callback);
  }

  removeEventListener(type, callback) {
    this.listeners[type] = (this.listeners[type] || []).filter(
      (listener) => listener !== callback,
    );
  }

  postMessage(data) {
    this.sentMessages.push(data);
  }

  dispatchMessage(data) {
    const event = new MessageEvent("message", { data });

    (this.listeners.message || []).forEach((listener) => listener(event));
  }

  close() {
    this.closed = true;
  }
}

function getChannel() {
  return MockBroadcastChannel.instances[
    MockBroadcastChannel.instances.length - 1
  ];
}

describe("Realtime Collaboration Workspace", () => {
  beforeEach(() => {
    localStorage.clear();
    MockBroadcastChannel.instances = [];
    vi.stubGlobal("BroadcastChannel", MockBroadcastChannel);
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("renders the collaboration workspace and its main features", () => {
    render(<App />);

    expect(screen.getByTestId("collaboration-workspace")).toBeTruthy();

    expect(screen.getByTestId("document-title")).toBeTruthy();
    expect(screen.getByTestId("document-editor")).toBeTruthy();
    expect(screen.getByTestId("sync-status")).toBeTruthy();
    expect(screen.getByTestId("presence-list")).toBeTruthy();
    expect(screen.getByTestId("typing-indicators")).toBeTruthy();
    expect(screen.getByTestId("document-lock")).toBeTruthy();
    expect(screen.getByTestId("comment-thread")).toBeTruthy();
    expect(screen.getByTestId("read-receipts")).toBeTruthy();
    expect(screen.getByTestId("version-history")).toBeTruthy();
  });

  it("updates the document and creates a new version when edited", async () => {
    render(<App />);

    const editor = screen.getByTestId("document-editor");
    const originalContent = editor.value;

    fireEvent.change(editor, {
      target: { value: "Updated shared document content" },
    });

    expect(editor.value).toBe("Updated shared document content");

    await waitFor(() => {
      const stored = JSON.parse(
        localStorage.getItem("mitii-realtime-collaboration-document"),
      );

      expect(stored.content).toBe("Updated shared document content");
      expect(stored.revision).toBeGreaterThan(1);
      expect(stored.versions.length).toBeGreaterThan(1);
    });

    expect(originalContent).not.toBe(editor.value);
  });

  it("allows collaborators to add comments and threaded replies", async () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("comment-input"), {
      target: { value: "Please review this section." },
    });

    fireEvent.click(screen.getByTestId("add-comment"));

    expect(screen.getByText("Please review this section.")).toBeTruthy();

    const commentThread = screen.getByTestId("comment-thread");
    const replyInput = within(commentThread).getByRole("textbox", {
      name: /reply to/i,
    });

    fireEvent.change(replyInput, {
      target: { value: "I have reviewed it." },
    });

    fireEvent.click(
      within(commentThread).getByRole("button", { name: "Reply" }),
    );

    expect(screen.getByText("I have reviewed it.")).toBeTruthy();
  });

  it("allows comment threads to be resolved and reopened", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("comment-input"), {
      target: { value: "Resolve this comment." },
    });

    fireEvent.click(screen.getByTestId("add-comment"));

    const thread = screen.getByTestId("comment-thread");

    fireEvent.click(within(thread).getByRole("button", { name: "Resolve" }));

    expect(within(thread).getByRole("button", { name: "Reopen" })).toBeTruthy();

    fireEvent.click(within(thread).getByRole("button", { name: "Reopen" }));

    expect(
      within(thread).getByRole("button", { name: "Resolve" }),
    ).toBeTruthy();
  });

  it("allows the current collaborator to lock and unlock the document", () => {
    render(<App />);

    const lockButton = screen.getByTestId("document-lock");

    fireEvent.click(lockButton);

    expect(lockButton.textContent).toContain("Locked by");

    fireEvent.click(lockButton);

    expect(lockButton.textContent).toContain("Lock document");
  });

  it("prevents editing when another collaborator holds the document lock", async () => {
    render(<App />);

    const channel = getChannel();

    channel.dispatchMessage({
      type: "document",
      sender: "another-session",
      document: {
        title: "Locked document",
        content: "Content controlled by another collaborator.",
        revision: 5,
        updatedAt: Date.now(),
        updatedBy: "Another collaborator",
        lock: {
          sessionId: "another-session",
          name: "Another collaborator",
          createdAt: Date.now(),
        },
        comments: [],
        versions: [],
        receipts: {},
      },
    });

    await waitFor(() => {
      expect(screen.getByTestId("document-editor").value).toBe(
        "Content controlled by another collaborator.",
      );
    });

    expect(screen.getByTestId("document-editor").readOnly).toBe(true);
  });

  it("receives document updates from another browser tab", async () => {
    render(<App />);

    const channel = getChannel();

    channel.dispatchMessage({
      type: "document",
      sender: "remote-session",
      document: {
        title: "Remote document",
        content: "Content received from another tab.",
        revision: 10,
        updatedAt: Date.now(),
        updatedBy: "Remote collaborator",
        lock: null,
        comments: [],
        versions: [],
        receipts: {},
      },
    });

    await waitFor(() => {
      expect(screen.getByTestId("document-editor").value).toBe(
        "Content received from another tab.",
      );

      expect(screen.getByTestId("document-title").value).toBe(
        "Remote document",
      );
    });
  });

  it("previews an earlier version and allows restoring it", async () => {
    render(<App />);

    const editor = screen.getByTestId("document-editor");
    const originalContent = editor.value;

    fireEvent.change(editor, {
      target: { value: "A newer document version." },
    });

    const history = screen.getByTestId("version-history");

    fireEvent.click(
      within(history).getAllByRole("button", {
        name: "Preview / restore",
      })[1],
    );

    expect(
      screen.getByRole("dialog", {
        name: "Version preview",
      }),
    ).toBeTruthy();

    fireEvent.click(
      screen.getByRole("button", { name: "Restore this version" }),
    );

    await waitFor(() => {
      expect(editor.value).toBe(originalContent);
    });

    const stored = JSON.parse(
      localStorage.getItem("mitii-realtime-collaboration-document"),
    );

    expect(stored.versions.length).toBeGreaterThan(2);
  });

  it("broadcasts typing activity when the document is edited", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("document-editor"), {
      target: { value: "Typing a new message." },
    });

    const channel = getChannel();

    expect(
      channel.sentMessages.some(
        (message) => message.type === "typing" && message.active === true,
      ),
    ).toBe(true);
  });
});

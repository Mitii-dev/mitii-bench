import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { App } from "../src/App.jsx";

class MockWorker {
  static instances = [];

  constructor(url, options) {
    this.url = url;
    this.options = options;
    this.messages = [];
    this.terminated = false;
    MockWorker.instances.push(this);
  }

  postMessage(message) {
    this.messages.push(message);
  }

  respond(data) {
    this.onmessage?.({ data });
  }

  terminate() {
    this.terminated = true;
  }
}

function getWorker() {
  return MockWorker.instances[0];
}

function getLastMessage(type) {
  return getWorker()
    .messages.filter((message) => message.type === type)
    .at(-1);
}

function completeBuild() {
  const request = getLastMessage("build");

  act(() => {
    getWorker().respond({
      type: "progress",
      requestId: request.requestId,
      progress: 50,
    });

    getWorker().respond({
      type: "built",
      requestId: request.requestId,
      count: 4,
    });
  });

  return request.requestId;
}

describe("Worker Search Index Builder", () => {
  beforeEach(() => {
    MockWorker.instances = [];
    vi.stubGlobal("Worker", MockWorker);
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("creates a module worker and renders the initial interface", () => {
    render(<App />);

    expect(getWorker()).toBeDefined();
    expect(getWorker().options).toEqual({ type: "module" });
    expect(screen.getByTestId("build-index")).toBeInTheDocument();
    expect(screen.getByTestId("cancel-build")).toBeDisabled();
    expect(screen.getByTestId("search-input")).toBeDisabled();
  });

  it("sends the initial documents to the worker", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("build-index"));

    const request = getLastMessage("build");

    expect(request.documents).toHaveLength(4);
    expect(request.documents[0].id).toBe("doc-1");
    expect(screen.getByTestId("cancel-build")).toBeEnabled();
  });

  it("displays worker progress and enables search after building", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("build-index"));

    const request = getLastMessage("build");

    act(() => {
      getWorker().respond({
        type: "progress",
        requestId: request.requestId,
        progress: 50,
      });
    });

    expect(screen.getByTestId("build-progress")).toHaveValue(50);

    act(() => {
      getWorker().respond({
        type: "built",
        requestId: request.requestId,
        count: 4,
      });
    });

    expect(screen.getByTestId("build-progress")).toHaveValue(100);
    expect(screen.getByTestId("search-input")).toBeEnabled();
    expect(screen.getByTestId("build-status")).toHaveTextContent(
      "Index ready: 4 documents",
    );
  });

  it("sends a cancellation request for the active build", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("build-index"));

    const buildRequest = getLastMessage("build");

    fireEvent.click(screen.getByTestId("cancel-build"));

    expect(getLastMessage("cancel")).toEqual({
      type: "cancel",
      requestId: buildRequest.requestId,
    });

    act(() => {
      getWorker().respond({
        type: "cancelled",
        requestId: buildRequest.requestId,
      });
    });

    expect(screen.getByTestId("build-status")).toHaveTextContent(
      "Build cancelled",
    );
    expect(screen.getByTestId("build-index")).toBeEnabled();
  });

  it("ignores progress from an unrelated build request", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("build-index"));

    const request = getLastMessage("build");

    act(() => {
      getWorker().respond({
        type: "progress",
        requestId: "unrelated-request",
        progress: 90,
      });
    });

    expect(screen.getByTestId("build-progress")).toHaveValue(0);

    act(() => {
      getWorker().respond({
        type: "progress",
        requestId: request.requestId,
        progress: 25,
      });
    });

    expect(screen.getByTestId("build-progress")).toHaveValue(25);
  });

  it("sends search requests and displays matching results", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("build-index"));
    completeBuild();

    fireEvent.change(screen.getByTestId("search-input"), {
      target: { value: "react workers" },
    });

    fireEvent.click(screen.getByTestId("search-button"));

    const request = getLastMessage("search");

    expect(request.query).toBe("react workers");

    act(() => {
      getWorker().respond({
        type: "results",
        requestId: request.requestId,
        results: [
          {
            id: "doc-1",
            title: "React Workers",
            content: "Web Workers keep React interfaces responsive.",
            score: 3,
          },
        ],
      });
    });

    expect(screen.getByTestId("search-results")).toHaveTextContent(
      "React Workers",
    );
    expect(screen.getByTestId("search-result")).toHaveTextContent("Score: 3");
  });

  it("sends incremental document updates without starting another build", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("build-index"));
    completeBuild();

    fireEvent.change(screen.getByTestId("document-id"), {
      target: { value: "doc-5" },
    });
    fireEvent.change(screen.getByTestId("document-title"), {
      target: { value: "Worker Updates" },
    });
    fireEvent.change(screen.getByTestId("document-content"), {
      target: { value: "Incremental search index updates." },
    });

    fireEvent.click(screen.getByTestId("update-document"));

    const request = getLastMessage("update");

    expect(request.document).toEqual({
      id: "doc-5",
      title: "Worker Updates",
      content: "Incremental search index updates.",
    });

    expect(
      getWorker().messages.filter((message) => message.type === "build"),
    ).toHaveLength(1);

    act(() => {
      getWorker().respond({
        type: "updated",
        requestId: request.requestId,
        documentId: "doc-5",
      });
    });

    expect(screen.getByTestId("build-status")).toHaveTextContent(
      "Updated document: doc-5",
    );
  });

  it("displays worker errors", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("build-index"));

    const request = getLastMessage("build");

    act(() => {
      getWorker().respond({
        type: "error",
        requestId: request.requestId,
        error: "Unable to build index.",
      });
    });

    expect(screen.getByTestId("worker-error")).toHaveTextContent(
      "Unable to build index.",
    );
    expect(screen.getByTestId("build-index")).toBeEnabled();
  });

  it("terminates the worker when the component unmounts", () => {
    const { unmount } = render(<App />);

    const worker = getWorker();

    unmount();

    expect(worker.terminated).toBe(true);
  });
});

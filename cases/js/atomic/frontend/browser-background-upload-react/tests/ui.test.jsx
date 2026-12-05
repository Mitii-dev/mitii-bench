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

const CHUNK_SIZE = 1024 * 1024;

let sessions;
let chunkRequests;
let failChunkIndex;
let chunkStarted;
let pauseFirstChunk;

function jsonResponse(body, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  };
}

function createFile(name, size) {
  return new File([new Uint8Array(size)], name, {
    type: "application/octet-stream",
    lastModified: 1700000000000,
  });
}

function setupFetch() {
  sessions = new Map();
  chunkRequests = [];
  failChunkIndex = null;
  pauseFirstChunk = false;
  chunkStarted = null;

  globalThis.fetch = vi.fn(async (input, options = {}) => {
    const url = String(input);
    const method = options.method || "GET";

    if (url === "/api/uploads/init" && method === "POST") {
      const body = JSON.parse(options.body);

      let session = [...sessions.values()].find(
        (item) => item.fileKey === body.fileKey,
      );

      if (!session) {
        session = {
          uploadId: `session-${sessions.size + 1}`,
          fileKey: body.fileKey,
          uploadedChunks: [],
          status: "uploading",
        };

        sessions.set(session.uploadId, session);
      }

      return jsonResponse({
        uploadId: session.uploadId,
        uploadedChunks: [...session.uploadedChunks],
        status: session.status,
      });
    }

    const sessionMatch = url.match(/^\/api\/uploads\/([^/]+)$/);

    if (sessionMatch && method === "GET") {
      const session = sessions.get(decodeURIComponent(sessionMatch[1]));

      if (!session) {
        return jsonResponse({ error: "Not found" }, 404);
      }

      return jsonResponse({
        uploadId: session.uploadId,
        uploadedChunks: [...session.uploadedChunks],
        status: session.status,
      });
    }

    const chunkMatch = url.match(/^\/api\/uploads\/([^/]+)\/chunks\/(\d+)$/);

    if (chunkMatch && method === "PUT") {
      const uploadId = decodeURIComponent(chunkMatch[1]);
      const chunkIndex = Number(chunkMatch[2]);
      const session = sessions.get(uploadId);

      chunkRequests.push({
        uploadId,
        chunkIndex,
        contentRange: options.headers["Content-Range"],
        body: options.body,
      });

      if (pauseFirstChunk && chunkIndex === 0) {
        chunkStarted?.();

        return new Promise((resolve, reject) => {
          options.signal.addEventListener(
            "abort",
            () => {
              reject(new DOMException("Aborted", "AbortError"));
            },
            { once: true },
          );
        });
      }

      if (failChunkIndex === chunkIndex) {
        failChunkIndex = null;
        return jsonResponse({ error: "Chunk failed" }, 500);
      }

      if (!session.uploadedChunks.includes(chunkIndex)) {
        session.uploadedChunks.push(chunkIndex);
      }

      return jsonResponse({ accepted: true });
    }

    const completeMatch = url.match(/^\/api\/uploads\/([^/]+)\/complete$/);

    if (completeMatch && method === "POST") {
      const session = sessions.get(decodeURIComponent(completeMatch[1]));

      if (!session) {
        return jsonResponse({ error: "Not found" }, 404);
      }

      session.status = "completed";

      return jsonResponse({
        uploadId: session.uploadId,
        status: "completed",
      });
    }

    throw new Error(`Unexpected request: ${method} ${url}`);
  });
}

function getUploadItem(fileName) {
  const items = screen.getAllByTestId("upload-item");

  return items.find(
    (item) =>
      within(item).getByTestId("upload-file-name").textContent === fileName,
  );
}

function selectFiles(files) {
  fireEvent.change(screen.getByTestId("file-input"), {
    target: { files },
  });
}

async function waitForStatus(fileName, status) {
  await waitFor(() => {
    expect(
      within(getUploadItem(fileName)).getByTestId("upload-status"),
    ).toHaveTextContent(status);
  });
}

const originalFetch = Object.getOwnPropertyDescriptor(globalThis, "fetch");

describe("Resumable Background Upload Manager", () => {
  beforeEach(() => {
    localStorage.clear();
    setupFetch();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    if (originalFetch) {
      Object.defineProperty(globalThis, "fetch", originalFetch);
    } else {
      delete globalThis.fetch;
    }
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it("renders the upload manager and file selector", () => {
    render(<App />);

    expect(screen.getByTestId("upload-manager")).toBeInTheDocument();

    expect(screen.getByTestId("file-input")).toHaveAttribute("multiple");

    expect(screen.getByTestId("upload-list")).toBeInTheDocument();
  });

  it("uploads a file in chunks and reports completed progress", async () => {
    render(<App />);

    const file = createFile("large-file.bin", CHUNK_SIZE + 100);

    selectFiles([file]);

    await waitForStatus("large-file.bin", "Completed");

    expect(chunkRequests).toHaveLength(2);

    expect(chunkRequests[0].chunkIndex).toBe(0);
    expect(chunkRequests[0].contentRange).toBe(
      `bytes 0-${CHUNK_SIZE - 1}/${CHUNK_SIZE + 100}`,
    );

    expect(chunkRequests[1].chunkIndex).toBe(1);
    expect(chunkRequests[1].contentRange).toBe(
      `bytes ${CHUNK_SIZE}-${CHUNK_SIZE + 99}/${CHUNK_SIZE + 100}`,
    );

    expect(
      within(getUploadItem("large-file.bin")).getByTestId("upload-progress"),
    ).toHaveTextContent("100%");
  });

  it("resumes from chunks already confirmed by the server", async () => {
    const file = createFile("resume.bin", CHUNK_SIZE + 200);

    const fileKey = `${file.name}-${file.size}-${file.lastModified}`;

    sessions.set("existing-session", {
      uploadId: "existing-session",
      fileKey,
      uploadedChunks: [0],
      status: "uploading",
    });

    localStorage.setItem(`background-upload:${fileKey}`, "existing-session");

    render(<App />);

    selectFiles([file]);

    await waitForStatus("resume.bin", "Completed");

    expect(chunkRequests).toHaveLength(1);
    expect(chunkRequests[0].chunkIndex).toBe(1);
    expect(chunkRequests[0].uploadId).toBe("existing-session");
  });

  it("retries a failed upload without resending confirmed chunks", async () => {
    failChunkIndex = 1;

    render(<App />);

    const file = createFile("retry.bin", CHUNK_SIZE + 100);

    selectFiles([file]);

    await waitForStatus("retry.bin", "Failed");

    expect(
      within(getUploadItem("retry.bin")).getByTestId("upload-error"),
    ).toBeInTheDocument();

    fireEvent.click(
      within(getUploadItem("retry.bin")).getByTestId("retry-upload"),
    );

    await waitForStatus("retry.bin", "Completed");

    expect(chunkRequests.map((request) => request.chunkIndex)).toEqual([
      0, 1, 1,
    ]);
  });

  it("pauses an in-flight chunk and resumes the upload", async () => {
    pauseFirstChunk = true;

    let markChunkStarted;

    const started = new Promise((resolve) => {
      markChunkStarted = resolve;
    });

    chunkStarted = markChunkStarted;

    render(<App />);

    const file = createFile("pause.bin", CHUNK_SIZE + 10);

    selectFiles([file]);

    await started;

    fireEvent.click(
      within(getUploadItem("pause.bin")).getByTestId("pause-upload"),
    );

    await waitForStatus("pause.bin", "Paused");

    pauseFirstChunk = false;

    fireEvent.click(
      within(getUploadItem("pause.bin")).getByTestId("resume-upload"),
    );

    await waitForStatus("pause.bin", "Completed");

    expect(
      within(getUploadItem("pause.bin")).getByTestId("upload-progress"),
    ).toHaveTextContent("100%");
  });

  it("completes zero-byte files without sending chunk requests", async () => {
    render(<App />);

    selectFiles([createFile("empty.bin", 0)]);

    await waitForStatus("empty.bin", "Completed");

    expect(chunkRequests).toHaveLength(0);

    expect(
      within(getUploadItem("empty.bin")).getByTestId("upload-progress"),
    ).toHaveTextContent("100%");
  });

  it("tracks progress independently for multiple files", async () => {
    render(<App />);

    selectFiles([
      createFile("first.bin", 100),
      createFile("second.bin", CHUNK_SIZE + 100),
    ]);

    await waitForStatus("first.bin", "Completed");
    await waitForStatus("second.bin", "Completed");

    expect(
      within(getUploadItem("first.bin")).getByTestId("upload-progress"),
    ).toHaveTextContent("100%");

    expect(
      within(getUploadItem("second.bin")).getByTestId("upload-progress"),
    ).toHaveTextContent("100%");

    expect(new Set(chunkRequests.map((request) => request.uploadId)).size).toBe(
      2,
    );
  });
});

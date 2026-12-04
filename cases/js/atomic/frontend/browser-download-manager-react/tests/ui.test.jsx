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

const originalFetch = Object.getOwnPropertyDescriptor(globalThis, "fetch");
const originalCreateObjectURL = Object.getOwnPropertyDescriptor(
  URL,
  "createObjectURL",
);
const originalRevokeObjectURL = Object.getOwnPropertyDescriptor(
  URL,
  "revokeObjectURL",
);
const originalAnchorClick = HTMLAnchorElement.prototype.click;

let fetchMock;
let downloadClicks;

function createResponse({
  status = 200,
  contentLength = "4",
  contentType = "application/octet-stream",
  chunks = [new Uint8Array([1, 2, 3, 4])],
} = {}) {
  let index = 0;

  return {
    ok: status >= 200 && status < 300,
    status,
    headers: {
      get(name) {
        if (name.toLowerCase() === "content-length") {
          return contentLength;
        }

        if (name.toLowerCase() === "content-type") {
          return contentType;
        }

        return null;
      },
    },
    body: {
      getReader() {
        return {
          async read() {
            if (index < chunks.length) {
              return {
                done: false,
                value: chunks[index++],
              };
            }

            return { done: true };
          },
          async cancel() {},
        };
      },
    },
  };
}

function setupBrowserDownloadMocks() {
  downloadClicks = [];

  Object.defineProperty(URL, "createObjectURL", {
    configurable: true,
    value: vi.fn(() => "blob:test-download"),
  });

  Object.defineProperty(URL, "revokeObjectURL", {
    configurable: true,
    value: vi.fn(),
  });

  HTMLAnchorElement.prototype.click = function click() {
    downloadClicks.push({
      href: this.href,
      filename: this.download,
    });
  };

  fetchMock = vi.fn();
  globalThis.fetch = fetchMock;
}

function restoreProperty(target, name, descriptor) {
  if (descriptor) {
    Object.defineProperty(target, name, descriptor);
  } else {
    delete target[name];
  }
}

function addDownload(url, filename) {
  fireEvent.change(screen.getByTestId("download-url"), {
    target: { value: url },
  });

  fireEvent.change(screen.getByTestId("download-filename"), {
    target: { value: filename },
  });

  fireEvent.click(screen.getByTestId("add-download"));
}

function getDownloadItem(filename) {
  return screen
    .getAllByTestId("download-item")
    .find(
      (item) =>
        within(item).getByTestId("download-file-name").textContent === filename,
    );
}

async function waitForStatus(filename, status) {
  await waitFor(() => {
    expect(
      within(getDownloadItem(filename)).getByTestId("download-status"),
    ).toHaveTextContent(status);
  });
}

describe("Multi-File Download Manager", () => {
  beforeEach(() => {
    setupBrowserDownloadMocks();
  });

  afterEach(() => {
    cleanup();

    restoreProperty(globalThis, "fetch", originalFetch);
    restoreProperty(URL, "createObjectURL", originalCreateObjectURL);
    restoreProperty(URL, "revokeObjectURL", originalRevokeObjectURL);

    HTMLAnchorElement.prototype.click = originalAnchorClick;

    vi.restoreAllMocks();
  });

  it("renders the download manager and browser limitations", () => {
    render(<App />);

    expect(screen.getByTestId("download-manager")).toBeInTheDocument();

    expect(screen.getByTestId("download-url")).toBeInTheDocument();

    expect(screen.getByTestId("download-filename")).toBeInTheDocument();

    expect(screen.getByTestId("download-limitations")).toHaveTextContent(
      "CORS",
    );
  });

  it("validates URLs and filenames before adding a download", () => {
    render(<App />);

    addDownload("invalid-url", "file.zip");

    expect(screen.getByTestId("download-error")).toHaveTextContent(
      "valid HTTP or HTTPS URL",
    );

    addDownload("https://example.com/file.zip", "");

    expect(screen.getByTestId("download-error")).toHaveTextContent("filename");

    expect(screen.queryAllByTestId("download-item")).toHaveLength(0);
  });

  it("downloads a file and reports completed progress", async () => {
    fetchMock.mockResolvedValue(createResponse());

    render(<App />);

    addDownload("https://example.com/archive.zip", "archive.zip");

    await waitForStatus("archive.zip", "Completed");

    expect(fetchMock).toHaveBeenCalledWith(
      "https://example.com/archive.zip",
      expect.objectContaining({ method: "GET" }),
    );

    expect(downloadClicks).toHaveLength(1);
    expect(downloadClicks[0].filename).toBe("archive.zip");

    expect(
      within(getDownloadItem("archive.zip")).getByTestId("download-progress"),
    ).toHaveTextContent("100%");

    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:test-download");
  });

  it("processes queued downloads sequentially", async () => {
    fetchMock
      .mockResolvedValueOnce(createResponse())
      .mockResolvedValueOnce(createResponse());

    render(<App />);

    addDownload("https://example.com/first.zip", "first.zip");
    addDownload("https://example.com/second.zip", "second.zip");

    await waitForStatus("first.zip", "Completed");
    await waitForStatus("second.zip", "Completed");

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(downloadClicks.map((item) => item.filename)).toEqual([
      "first.zip",
      "second.zip",
    ]);
  });

  it("marks failed downloads and allows retry", async () => {
    fetchMock
      .mockResolvedValueOnce({
        ok: false,
        status: 500,
        headers: { get: () => null },
      })
      .mockResolvedValueOnce(createResponse());

    render(<App />);

    addDownload("https://example.com/retry.zip", "retry.zip");

    await waitForStatus("retry.zip", "Failed");

    expect(
      within(getDownloadItem("retry.zip")).getByTestId("download-error"),
    ).toHaveTextContent("500");

    fireEvent.click(
      within(getDownloadItem("retry.zip")).getByTestId("retry-download"),
    );

    await waitForStatus("retry.zip", "Completed");

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(downloadClicks).toHaveLength(1);
  });

  it("does not add duplicate active or completed URLs", async () => {
    fetchMock.mockResolvedValue(createResponse());

    render(<App />);

    addDownload("https://example.com/same.zip", "same.zip");

    await waitForStatus("same.zip", "Completed");

    addDownload("https://example.com/same.zip", "another-name.zip");

    expect(screen.getByTestId("download-error")).toHaveTextContent(
      "already queued",
    );

    expect(screen.getAllByTestId("download-item")).toHaveLength(1);
  });

  it("shows indeterminate progress when Content-Length is unavailable", async () => {
    fetchMock.mockResolvedValue(createResponse({ contentLength: null }));

    render(<App />);

    addDownload("https://example.com/unknown-size.bin", "unknown.bin");

    await waitForStatus("unknown.bin", "Completed");

    expect(
      within(getDownloadItem("unknown.bin")).getByTestId("download-progress"),
    ).toHaveTextContent("100%");
  });

  it("continues the queue after a previous download fails", async () => {
    fetchMock
      .mockResolvedValueOnce({
        ok: false,
        status: 503,
        headers: { get: () => null },
      })
      .mockResolvedValueOnce(createResponse());

    render(<App />);

    addDownload("https://example.com/broken.zip", "broken.zip");
    addDownload("https://example.com/working.zip", "working.zip");

    await waitForStatus("broken.zip", "Failed");
    await waitForStatus("working.zip", "Completed");

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(downloadClicks).toHaveLength(1);
    expect(downloadClicks[0].filename).toBe("working.zip");
  });
});

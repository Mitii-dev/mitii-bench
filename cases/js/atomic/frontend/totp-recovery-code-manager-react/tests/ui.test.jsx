import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { App } from "../src/App.jsx";

const initialStatus = {
  codes: [
    {
      id: "code-1",
      createdAt: "2026-01-10T10:00:00.000Z",
      usedAt: null,
    },
    {
      id: "code-2",
      createdAt: "2026-01-10T10:00:00.000Z",
      usedAt: "2026-01-11T10:00:00.000Z",
    },
  ],
  total: 2,
  remaining: 1,
  generatedAt: "2026-01-10T10:00:00.000Z",
};

function jsonResponse(data, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => data,
  };
}

function setupFetch({
  initial = initialStatus,
  generated = ["NEW-CODE-ONE", "NEW-CODE-TWO"],
  regenerated = ["FRESH-CODE-ONE", "FRESH-CODE-TWO"],
} = {}) {
  const fetchMock = vi.fn(async (url, options = {}) => {
    if (url === "/api/totp/recovery-codes" && options.method !== "POST") {
      return jsonResponse(initial);
    }

    if (url === "/api/totp/recovery-codes/generate") {
      return jsonResponse({
        codes: generated,
        generatedAt: "2026-01-12T10:00:00.000Z",
      });
    }

    if (url === "/api/totp/recovery-codes/regenerate") {
      return jsonResponse({
        codes: regenerated,
        generatedAt: "2026-01-13T10:00:00.000Z",
      });
    }

    throw new Error(`Unexpected request: ${url}`);
  });

  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("TOTP Recovery Code Manager", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("loads recovery-code usage and summary counts", async () => {
    setupFetch();
    render(<App />);

    expect((await screen.findByTestId("total-count")).textContent).toBe("2");
    expect(screen.getByTestId("remaining-count").textContent).toBe("1");
    expect(screen.getByTestId("used-count").textContent).toBe("1");

    expect(screen.getAllByTestId("recovery-code-item")).toHaveLength(2);
    expect(screen.getAllByText("Available")).toHaveLength(2);
    expect(screen.getAllByText("Used")).toHaveLength(2);
  });

  it("shows an empty state and allows initial code generation", async () => {
    const fetchMock = setupFetch({
      initial: {
        codes: [],
        total: 0,
        remaining: 0,
        generatedAt: null,
      },
    });

    render(<App />);

    expect(
      await screen.findByText("No recovery codes have been generated."),
    ).toBeTruthy();

    fireEvent.click(screen.getByTestId("generate-codes"));

    expect(await screen.findByTestId("one-time-disclosure")).toBeTruthy();
    expect(screen.getAllByTestId("generated-code")).toHaveLength(2);

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/totp/recovery-codes/generate",
      expect.objectContaining({ method: "POST" }),
    );
  });

  it("hides plaintext codes after disclosure acknowledgment", async () => {
    setupFetch({
      initial: {
        codes: [],
        total: 0,
        remaining: 0,
      },
    });

    render(<App />);
    fireEvent.click(await screen.findByTestId("generate-codes"));

    expect(await screen.findByText("NEW-CODE-ONE")).toBeTruthy();

    fireEvent.click(screen.getByTestId("acknowledge-disclosure"));

    expect(screen.queryByTestId("one-time-disclosure")).toBeNull();
    expect(screen.queryByText("NEW-CODE-ONE")).toBeNull();
    expect(screen.queryByText("NEW-CODE-TWO")).toBeNull();
  });

  it("requires confirmation before regenerating existing codes", async () => {
    const fetchMock = setupFetch();
    render(<App />);

    fireEvent.click(await screen.findByTestId("regenerate-codes"));

    expect(screen.getByTestId("confirm-regeneration")).toBeTruthy();

    expect(
      fetchMock.mock.calls.some(
        ([url]) => url === "/api/totp/recovery-codes/regenerate",
      ),
    ).toBe(false);

    fireEvent.click(screen.getByTestId("cancel-regeneration"));

    expect(screen.queryByTestId("confirm-regeneration")).toBeNull();
    expect(
      fetchMock.mock.calls.some(
        ([url]) => url === "/api/totp/recovery-codes/regenerate",
      ),
    ).toBe(false);
  });

  it("regenerates codes only after confirmation and discloses the new codes", async () => {
    const fetchMock = setupFetch();
    render(<App />);

    fireEvent.click(await screen.findByTestId("regenerate-codes"));
    fireEvent.click(screen.getByTestId("confirm-regeneration"));

    expect(await screen.findByText("FRESH-CODE-ONE")).toBeTruthy();
    expect(screen.getByText("FRESH-CODE-TWO")).toBeTruthy();

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/totp/recovery-codes/regenerate",
      expect.objectContaining({ method: "POST" }),
    );

    expect(screen.getByTestId("success-message").textContent).toContain(
      "Previous codes have been invalidated.",
    );
  });

  it("does not display plaintext codes in the usage list", async () => {
    setupFetch();
    render(<App />);

    await screen.findByTestId("total-count");

    expect(screen.getByTestId("recovery-code-list").textContent).not.toContain(
      "ABCD",
    );
    expect(screen.queryByTestId("generated-code")).toBeNull();
  });

  it("shows a status-loading error when the initial request fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          jsonResponse({ message: "Status unavailable" }, 503),
        ),
    );

    render(<App />);

    expect((await screen.findByTestId("error-message")).textContent).toContain(
      "Status unavailable",
    );

    expect(screen.queryByTestId("total-count")).toBeNull();
  });

  it("shows a generation error when the generate request fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url) => {
        if (url === "/api/totp/recovery-codes") {
          return jsonResponse({
            codes: [],
            total: 0,
            remaining: 0,
          });
        }

        return jsonResponse({ message: "Generation failed" }, 500);
      }),
    );

    render(<App />);
    fireEvent.click(await screen.findByTestId("generate-codes"));

    expect((await screen.findByTestId("error-message")).textContent).toContain(
      "Generation failed",
    );

    expect(screen.queryByTestId("one-time-disclosure")).toBeNull();
  });

  it("shows a regeneration error without disclosing new codes", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url) => {
        if (url === "/api/totp/recovery-codes") {
          return jsonResponse(initialStatus);
        }

        return jsonResponse({ message: "Regeneration failed" }, 500);
      }),
    );

    render(<App />);

    fireEvent.click(await screen.findByTestId("regenerate-codes"));
    fireEvent.click(screen.getByTestId("confirm-regeneration"));

    expect((await screen.findByTestId("error-message")).textContent).toContain(
      "Regeneration failed",
    );

    expect(screen.queryByTestId("one-time-disclosure")).toBeNull();
  });

  it("does not allow repeated regeneration confirmation while a request is pending", async () => {
    let resolveRegeneration;

    vi.stubGlobal(
      "fetch",
      vi.fn((url) => {
        if (url === "/api/totp/recovery-codes") {
          return Promise.resolve(jsonResponse(initialStatus));
        }

        if (url === "/api/totp/recovery-codes/regenerate") {
          return new Promise((resolve) => {
            resolveRegeneration = resolve;
          });
        }

        return Promise.resolve(jsonResponse({}));
      }),
    );

    render(<App />);

    fireEvent.click(await screen.findByTestId("regenerate-codes"));

    const confirmButton = screen.getByTestId("confirm-regeneration");
    fireEvent.click(confirmButton);

    await waitFor(() => {
      expect(confirmButton.disabled).toBe(true);
    });

    expect(
      vi
        .mocked(fetch)
        .mock.calls.filter(
          ([url]) => url === "/api/totp/recovery-codes/regenerate",
        ),
    ).toHaveLength(1);

    resolveRegeneration(
      jsonResponse({
        codes: ["ONCE-ONLY-CODE"],
        generatedAt: "2026-01-13T10:00:00.000Z",
      }),
    );

    expect(await screen.findByText("ONCE-ONLY-CODE")).toBeTruthy();
  });
});

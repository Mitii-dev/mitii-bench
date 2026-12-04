import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { App } from "../src/App.jsx";

const existingCredential = {
  id: "credential-123",
  name: "Work laptop",
  createdAt: "2026-01-01T12:00:00.000Z",
  transports: ["internal"],
};

const registrationOptions = {
  challenge: "AQID",
  rp: {
    name: "Example",
    id: "example.com",
  },
  user: {
    id: "BAUG",
    name: "user@example.com",
    displayName: "Example User",
  },
  pubKeyCredParams: [{ type: "public-key", alg: -7 }],
  timeout: 60000,
  attestation: "none",
  excludeCredentials: [],
};

function jsonResponse(body, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  };
}

function emptyResponse(status = 204) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => {
      throw new Error("No response body");
    },
  };
}

function setupWebAuthn() {
  Object.defineProperty(window, "isSecureContext", {
    configurable: true,
    value: true,
  });

  Object.defineProperty(window, "PublicKeyCredential", {
    configurable: true,
    value: class PublicKeyCredential {},
  });

  Object.defineProperty(navigator, "credentials", {
    configurable: true,
    value: {
      create: vi.fn(),
    },
  });
}

function createBrowserCredential() {
  const clientDataJSON = new Uint8Array([1, 2, 3]).buffer;
  const attestationObject = new Uint8Array([4, 5, 6]).buffer;
  const rawId = new Uint8Array([7, 8, 9]).buffer;

  return {
    id: "browser-credential-id",
    rawId,
    type: "public-key",
    response: {
      clientDataJSON,
      attestationObject,
      getTransports: () => ["internal"],
    },
  };
}

async function renderAndWaitForList(fetchMock) {
  vi.stubGlobal("fetch", fetchMock);
  render(<App />);

  await waitFor(() => {
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/webauthn/credentials",
      expect.objectContaining({ method: undefined }),
    );
  });
}

describe("WebAuthn Credential Manager", () => {
  beforeEach(() => {
    setupWebAuthn();
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("shows browser capability and disables registration when unsupported", async () => {
    Object.defineProperty(window, "PublicKeyCredential", {
      configurable: true,
      value: undefined,
    });

    const fetchMock = vi
      .fn()
      .mockResolvedValue(jsonResponse({ credentials: [] }));

    vi.stubGlobal("fetch", fetchMock);
    render(<App />);

    expect(screen.getByTestId("browser-capability").textContent).toContain(
      "does not support WebAuthn",
    );

    expect(screen.getByTestId("register-passkey").disabled).toBe(true);
  });

  it("loads and displays saved credentials", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(jsonResponse({ credentials: [existingCredential] }));

    vi.stubGlobal("fetch", fetchMock);
    render(<App />);

    expect(await screen.findByTestId("credential-credential-123")).toBeTruthy();

    expect(screen.getByText("Work laptop")).toBeTruthy();
    expect(screen.getByText(/internal/)).toBeTruthy();
    expect(screen.queryByTestId("empty-credentials")).toBeNull();
  });

  it("shows an empty state when no credentials exist", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(jsonResponse({ credentials: [] }));

    vi.stubGlobal("fetch", fetchMock);
    render(<App />);

    expect(await screen.findByTestId("empty-credentials")).toBeTruthy();
  });

  it("registers a passkey and sends the serialized credential for verification", async () => {
    const browserCredential = createBrowserCredential();
    navigator.credentials.create.mockResolvedValue(browserCredential);

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ credentials: [] }))
      .mockResolvedValueOnce(jsonResponse(registrationOptions))
      .mockResolvedValueOnce(
        jsonResponse({
          credential: {
            id: "new-credential",
            name: "New passkey",
            createdAt: "2026-01-02T12:00:00.000Z",
            transports: ["internal"],
          },
        }),
      )
      .mockResolvedValueOnce(
        jsonResponse({
          credentials: [
            {
              id: "new-credential",
              name: "New passkey",
              createdAt: "2026-01-02T12:00:00.000Z",
              transports: ["internal"],
            },
          ],
        }),
      );

    vi.stubGlobal("fetch", fetchMock);
    render(<App />);

    await screen.findByTestId("empty-credentials");
    fireEvent.click(screen.getByTestId("register-passkey"));

    await waitFor(() => {
      expect(navigator.credentials.create).toHaveBeenCalledTimes(1);
    });

    const createOptions =
      navigator.credentials.create.mock.calls[0][0].publicKey;

    expect(createOptions.challenge).toBeInstanceOf(ArrayBuffer);
    expect(createOptions.user.id).toBeInstanceOf(ArrayBuffer);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/webauthn/registration/verify",
        expect.objectContaining({
          method: "POST",
          headers: { "Content-Type": "application/json" },
        }),
      );
    });

    const verificationCall = fetchMock.mock.calls.find(
      ([url]) => url === "/api/webauthn/registration/verify",
    );

    const payload = JSON.parse(verificationCall[1].body);

    expect(payload.id).toBe("browser-credential-id");
    expect(payload.type).toBe("public-key");
    expect(payload.response.transports).toEqual(["internal"]);
    expect(payload.response.clientDataJSON).toBe("AQID");
    expect(payload.response.attestationObject).toBe("BAUG");

    expect(await screen.findByTestId("success-message")).toBeTruthy();
    expect(await screen.findByTestId("credential-new-credential")).toBeTruthy();
  });

  it("does not save a passkey when the browser ceremony is cancelled", async () => {
    navigator.credentials.create.mockRejectedValue(
      new DOMException("User cancelled", "NotAllowedError"),
    );

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ credentials: [] }))
      .mockResolvedValueOnce(jsonResponse(registrationOptions));

    vi.stubGlobal("fetch", fetchMock);
    render(<App />);

    await screen.findByTestId("empty-credentials");
    fireEvent.click(screen.getByTestId("register-passkey"));

    expect((await screen.findByTestId("error-message")).textContent).toContain(
      "cancelled",
    );

    expect(
      fetchMock.mock.calls.some(
        ([url]) => url === "/api/webauthn/registration/verify",
      ),
    ).toBe(false);
  });

  it("reports malformed registration options", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ credentials: [] }))
      .mockResolvedValueOnce(jsonResponse({ challenge: "AQID" }));

    vi.stubGlobal("fetch", fetchMock);
    render(<App />);

    await screen.findByTestId("empty-credentials");
    fireEvent.click(screen.getByTestId("register-passkey"));

    expect((await screen.findByTestId("error-message")).textContent).toContain(
      "registration options are invalid",
    );
  });

  it("renames a credential only after the server confirms the change", async () => {
    const renamedCredential = {
      ...existingCredential,
      name: "Personal laptop",
    };

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        jsonResponse({ credentials: [existingCredential] }),
      )
      .mockResolvedValueOnce(jsonResponse({ credential: renamedCredential }));

    vi.stubGlobal("fetch", fetchMock);
    render(<App />);

    await screen.findByTestId("credential-credential-123");
    fireEvent.click(screen.getByTestId("rename-credential-123"));

    const input = screen.getByTestId("rename-input-credential-123");
    fireEvent.change(input, {
      target: { value: "  Personal laptop  " },
    });

    fireEvent.click(screen.getByTestId("save-rename-credential-123"));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/webauthn/credentials/credential-123",
        expect.objectContaining({
          method: "PATCH",
          body: JSON.stringify({ name: "Personal laptop" }),
        }),
      );
    });

    expect(await screen.findByText("Personal laptop")).toBeTruthy();
    expect(
      (await screen.findByTestId("success-message")).textContent,
    ).toContain("renamed");
  });

  it("rejects a blank credential name", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(jsonResponse({ credentials: [existingCredential] }));

    vi.stubGlobal("fetch", fetchMock);
    render(<App />);

    await screen.findByTestId("credential-credential-123");
    fireEvent.click(screen.getByTestId("rename-credential-123"));

    fireEvent.change(screen.getByTestId("rename-input-credential-123"), {
      target: { value: "   " },
    });

    fireEvent.click(screen.getByTestId("save-rename-credential-123"));

    expect((await screen.findByTestId("error-message")).textContent).toContain(
      "cannot be blank",
    );

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("does not remove a credential if revocation fails", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        jsonResponse({ credentials: [existingCredential] }),
      )
      .mockResolvedValueOnce(
        jsonResponse({ message: "Revocation failed" }, 500),
      );

    vi.stubGlobal("fetch", fetchMock);
    render(<App />);

    await screen.findByTestId("credential-credential-123");
    fireEvent.click(screen.getByTestId("revoke-credential-123"));

    expect((await screen.findByTestId("error-message")).textContent).toContain(
      "Revocation failed",
    );

    expect(screen.getByTestId("credential-credential-123")).toBeTruthy();
  });

  it("removes a credential only after successful revocation", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        jsonResponse({ credentials: [existingCredential] }),
      )
      .mockResolvedValueOnce(emptyResponse(204));

    vi.stubGlobal("fetch", fetchMock);
    render(<App />);

    await screen.findByTestId("credential-credential-123");
    fireEvent.click(screen.getByTestId("revoke-credential-123"));

    await waitFor(() => {
      expect(screen.queryByTestId("credential-credential-123")).toBeNull();
    });

    expect(
      (await screen.findByTestId("success-message")).textContent,
    ).toContain("revoked");
    expect(fetchMock.mock.calls[1][0]).toBe(
      "/api/webauthn/credentials/credential-123",
    );
  });

  it("shows a useful error when the credential list request fails", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(jsonResponse({ message: "Service unavailable" }, 503));

    vi.stubGlobal("fetch", fetchMock);
    render(<App />);

    expect((await screen.findByTestId("error-message")).textContent).toContain(
      "Service unavailable",
    );
  });
});

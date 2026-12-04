import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { App } from "../src/App.jsx";

const deviceCode = {
  device_code: "secret-device-code",
  user_code: "ABCD-EFGH",
  verification_uri: "https://example.com/device",
  expires_in: 30,
  interval: 1,
};

function jsonResponse(body, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  };
}

async function startFlow() {
  await act(async () => {
    fireEvent.click(screen.getByTestId("start-authorization"));
    await Promise.resolve();
    await Promise.resolve();
  });
}

async function advanceTime(milliseconds) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(milliseconds);
  });
}

describe("OAuth Device Authorization Flow", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("requests a device code and displays the user code and verification link", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(deviceCode));
    vi.stubGlobal("fetch", fetchMock);

    render(<App />);
    await startFlow();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe("/api/oauth/device/code");
    expect(screen.getByTestId("user-code").textContent).toBe("ABCD-EFGH");
    expect(screen.getByTestId("verification-link").getAttribute("href")).toBe(
      "https://example.com/device",
    );
    expect(screen.getByTestId("polling-interval").textContent).toContain(
      "1 seconds",
    );

    expect(screen.queryByText("secret-device-code")).toBeNull();
  });

  it("waits for the initial interval before polling and handles success", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse(deviceCode))
      .mockResolvedValueOnce(
        jsonResponse({
          access_token: "secret-access-token",
          token_type: "Bearer",
          expires_in: 3600,
        }),
      );

    vi.stubGlobal("fetch", fetchMock);
    render(<App />);

    await startFlow();

    expect(fetchMock).toHaveBeenCalledTimes(1);

    await advanceTime(999);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    await advanceTime(1);

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[1][0]).toBe("/api/oauth/device/token");
    expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toEqual({
      grant_type: "urn:ietf:params:oauth:grant-type:device_code",
      device_code: "secret-device-code",
    });

    expect(screen.getByTestId("authorization-status").textContent).toContain(
      "successfully",
    );
    expect(screen.queryByText("secret-access-token")).toBeNull();
  });

  it("continues polling when authorization is pending", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse(deviceCode))
      .mockResolvedValueOnce(
        jsonResponse({ error: "authorization_pending" }, 400),
      )
      .mockResolvedValueOnce(
        jsonResponse({
          access_token: "secret-access-token",
          token_type: "Bearer",
          expires_in: 3600,
        }),
      );

    vi.stubGlobal("fetch", fetchMock);
    render(<App />);

    await startFlow();
    await advanceTime(1000);

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(screen.getByTestId("authorization-status").textContent).toContain(
      "still pending",
    );

    await advanceTime(1000);

    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(screen.getByTestId("authorization-status").textContent).toContain(
      "successfully",
    );
  });

  it("increases the polling interval by five seconds after slow_down", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse(deviceCode))
      .mockResolvedValueOnce(jsonResponse({ error: "slow_down" }, 429))
      .mockResolvedValueOnce(
        jsonResponse({ error: "authorization_pending" }, 400),
      );

    vi.stubGlobal("fetch", fetchMock);
    render(<App />);

    await startFlow();
    await advanceTime(1000);

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(screen.getByTestId("polling-interval").textContent).toContain(
      "6 seconds",
    );

    await advanceTime(5999);
    expect(fetchMock).toHaveBeenCalledTimes(2);

    await advanceTime(1);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("stops polling when authorization is denied", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse(deviceCode))
      .mockResolvedValueOnce(jsonResponse({ error: "access_denied" }, 403));

    vi.stubGlobal("fetch", fetchMock);
    render(<App />);

    await startFlow();
    await advanceTime(1000);

    expect(screen.getByTestId("authorization-status").textContent).toContain(
      "denied",
    );

    await advanceTime(10000);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("stops polling when the device code expires", async () => {
    const shortLivedCode = {
      ...deviceCode,
      expires_in: 2,
    };

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse(shortLivedCode))
      .mockResolvedValueOnce(
        jsonResponse({ error: "authorization_pending" }, 400),
      );

    vi.stubGlobal("fetch", fetchMock);
    render(<App />);

    await startFlow();
    await advanceTime(1000);

    expect(fetchMock).toHaveBeenCalledTimes(2);

    await advanceTime(1000);

    expect(screen.getByTestId("authorization-status").textContent).toContain(
      "expired",
    );

    await advanceTime(10000);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("retries after a temporary server error", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse(deviceCode))
      .mockResolvedValueOnce(jsonResponse({}, 503))
      .mockResolvedValueOnce(
        jsonResponse({
          access_token: "secret-access-token",
          token_type: "Bearer",
          expires_in: 3600,
        }),
      );

    vi.stubGlobal("fetch", fetchMock);
    render(<App />);

    await startFlow();
    await advanceTime(1000);

    expect(screen.getByTestId("authorization-status").textContent).toContain(
      "Temporary server error",
    );

    await advanceTime(1000);

    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(screen.getByTestId("authorization-status").textContent).toContain(
      "successfully",
    );
  });

  it("shows an error when the device-code response is invalid", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({
        user_code: "ABCD-EFGH",
      }),
    );

    vi.stubGlobal("fetch", fetchMock);
    render(<App />);

    await startFlow();

    expect(screen.getByTestId("authorization-status").textContent).toContain(
      "invalid",
    );
    expect(screen.getByTestId("restart-authorization")).toBeTruthy();
  });
});

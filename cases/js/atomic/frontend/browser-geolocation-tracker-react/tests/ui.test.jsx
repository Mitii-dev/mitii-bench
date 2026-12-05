import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "../src/App.jsx";

describe("Geolocation Session Tracker", () => {
  let watchPosition;
  let clearWatch;
  let callbacks;

  beforeEach(() => {
    callbacks = [];

    watchPosition = vi.fn((success, error, options) => {
      callbacks.push({ success, error, options });
      return callbacks.length;
    });

    clearWatch = vi.fn();

    Object.defineProperty(navigator, "geolocation", {
      configurable: true,
      value: {
        watchPosition,
        clearWatch,
      },
    });
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  const grantConsent = async (user) => {
    await user.click(
      screen.getByRole("checkbox", {
        name: /I consent to sharing my location/i,
      }),
    );
  };

  const createPosition = ({
    latitude = 12.9716,
    longitude = 77.5946,
    accuracy = 10,
    timestamp = Date.now(),
  } = {}) => ({
    coords: { latitude, longitude, accuracy },
    timestamp,
  });

  it("does not request location before consent and tracking is started", async () => {
    const user = userEvent.setup();

    render(<App />);

    expect(watchPosition).not.toHaveBeenCalled();
    expect(
      screen.getByRole("button", { name: "Start Tracking" }),
    ).toBeDisabled();

    await grantConsent(user);

    expect(watchPosition).not.toHaveBeenCalled();
    expect(
      screen.getByRole("button", { name: "Start Tracking" }),
    ).toBeEnabled();

    await user.click(screen.getByRole("button", { name: "Start Tracking" }));

    expect(watchPosition).toHaveBeenCalledTimes(1);
    expect(watchPosition.mock.calls[0][2]).toMatchObject({
      enableHighAccuracy: true,
      maximumAge: 0,
    });
  });

  it("displays the latest position and its accuracy", async () => {
    const user = userEvent.setup();

    render(<App />);

    await grantConsent(user);
    await user.click(screen.getByRole("button", { name: "Start Tracking" }));

    act(() => {
      callbacks[0].success(createPosition());
    });

    expect(screen.getByText("12.971600")).toBeInTheDocument();
    expect(screen.getByText("77.594600")).toBeInTheDocument();
    expect(screen.getByText("±10 m")).toBeInTheDocument();
    expect(screen.getByText("Recorded location points: 1")).toBeInTheDocument();
    expect(screen.getByText("Status: tracking")).toBeInTheDocument();
  });

  it("pauses location updates and resumes without clearing history", async () => {
    const user = userEvent.setup();

    render(<App />);

    await grantConsent(user);
    await user.click(screen.getByRole("button", { name: "Start Tracking" }));

    act(() => {
      callbacks[0].success(createPosition());
    });

    await user.click(screen.getByRole("button", { name: "Pause" }));

    expect(clearWatch).toHaveBeenCalledWith(1);
    expect(screen.getByText("Status: paused")).toBeInTheDocument();

    act(() => {
      callbacks[0].success(createPosition({ latitude: 20, longitude: 30 }));
    });

    expect(screen.getByText("Recorded location points: 1")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Resume" }));

    expect(watchPosition).toHaveBeenCalledTimes(2);

    act(() => {
      callbacks[1].success(
        createPosition({ latitude: 13.05, longitude: 77.6 }),
      );
    });

    expect(screen.getByText("Recorded location points: 2")).toBeInTheDocument();
    expect(screen.getByText("Status: tracking")).toBeInTheDocument();
  });

  it("stops location updates when the session ends", async () => {
    const user = userEvent.setup();

    render(<App />);

    await grantConsent(user);
    await user.click(screen.getByRole("button", { name: "Start Tracking" }));

    act(() => {
      callbacks[0].success(createPosition());
    });

    await user.click(screen.getByRole("button", { name: "End Session" }));

    expect(clearWatch).toHaveBeenCalledWith(1);
    expect(screen.getByText("Status: completed")).toBeInTheDocument();
    expect(screen.getByText("Recorded location points: 1")).toBeInTheDocument();

    act(() => {
      callbacks[0].success(createPosition({ latitude: 40, longitude: 50 }));
    });

    expect(screen.getByText("Recorded location points: 1")).toBeInTheDocument();
  });

  it("shows a useful message when location permission is denied", async () => {
    const user = userEvent.setup();

    render(<App />);

    await grantConsent(user);
    await user.click(screen.getByRole("button", { name: "Start Tracking" }));

    act(() => {
      callbacks[0].error({
        code: 1,
        message: "User denied Geolocation",
      });
    });

    expect(screen.getByRole("alert")).toHaveTextContent("Permission denied");
    expect(screen.getByText("Status: error")).toBeInTheDocument();
  });

  it("stops tracking when consent is withdrawn", async () => {
    const user = userEvent.setup();

    render(<App />);

    await grantConsent(user);
    await user.click(screen.getByRole("button", { name: "Start Tracking" }));

    await user.click(
      screen.getByRole("checkbox", {
        name: /I consent to sharing my location/i,
      }),
    );

    expect(clearWatch).toHaveBeenCalledWith(1);
    expect(screen.getByText("Status: idle")).toBeInTheDocument();
  });

  it("exports recorded session data as JSON", async () => {
    const user = userEvent.setup();
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click");

    let exportedBlob;

    vi.stubGlobal("URL", {
      ...URL,
      createObjectURL: vi.fn((blob) => {
        exportedBlob = blob;
        return "blob:geolocation-session";
      }),
      revokeObjectURL: vi.fn(),
    });

    render(<App />);

    await grantConsent(user);
    await user.click(screen.getByRole("button", { name: "Start Tracking" }));

    act(() => {
      callbacks[0].success(createPosition());
    });

    await user.click(screen.getByRole("button", { name: "Export Data" }));

    expect(URL.createObjectURL).toHaveBeenCalledTimes(1);
    expect(clickSpy).toHaveBeenCalled();

    const payload = await new Promise((resolve, reject) => {
      const reader = new FileReader();

      reader.onload = () => resolve(JSON.parse(reader.result));
      reader.onerror = reject;

      reader.readAsText(exportedBlob);
    });

    expect(payload.startedAt).toBeTruthy();
    expect(payload.exportedAt).toBeTruthy();
    expect(payload.points).toHaveLength(1);
    expect(payload.points[0]).toMatchObject({
      latitude: 12.9716,
      longitude: 77.5946,
      accuracy: 10,
    });
    expect(payload.points[0].timestamp).toBeTruthy();
  });
});

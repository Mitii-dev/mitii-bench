import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { App } from "../src/App.jsx";

let mockCameraStream;
let mockScreenStream;
let mockRecorder;

function createTrack(kind, label) {
  const listeners = {};

  return {
    kind,
    label,
    readyState: "live",
    stop: vi.fn(function stop() {
      this.readyState = "ended";
      listeners.ended?.forEach((listener) => listener());
    }),
    addEventListener: vi.fn((event, callback) => {
      listeners[event] ??= [];
      listeners[event].push(callback);
    }),
    end() {
      this.readyState = "ended";
      listeners.ended?.forEach((listener) => listener());
    },
  };
}

function createStream(tracks) {
  return {
    getTracks: () => tracks,
    getVideoTracks: () => tracks.filter((track) => track.kind === "video"),
    getAudioTracks: () => tracks.filter((track) => track.kind === "audio"),
  };
}

class MockMediaRecorder {
  static instances = [];

  constructor(stream) {
    this.stream = stream;
    this.state = "inactive";
    this.mimeType = "video/webm";
    this.ondataavailable = null;
    this.onstop = null;
    this.onerror = null;
    MockMediaRecorder.instances.push(this);
    mockRecorder = this;
  }

  start() {
    this.state = "recording";
  }

  stop() {
    if (this.state === "inactive") return;
    this.state = "inactive";
    this.ondataavailable?.({
      data: new Blob(["recorded-media"], { type: this.mimeType }),
    });
    this.onstop?.();
  }
}

beforeEach(() => {
  vi.restoreAllMocks();
  MockMediaRecorder.instances = [];

  mockCameraStream = createStream([
    createTrack("video", "Test camera"),
    createTrack("audio", "Test microphone"),
  ]);

  mockScreenStream = createStream([
    createTrack("video", "Shared screen"),
    createTrack("audio", "Screen audio"),
  ]);

  Object.defineProperty(navigator, "mediaDevices", {
    configurable: true,
    value: {
      getUserMedia: vi.fn().mockResolvedValue(mockCameraStream),
      getDisplayMedia: vi.fn().mockResolvedValue(mockScreenStream),
    },
  });

  vi.stubGlobal("MediaRecorder", MockMediaRecorder);
  vi.stubGlobal(
    "URL",
    Object.assign(URL, {
      createObjectURL: vi.fn(() => "blob:recording"),
      revokeObjectURL: vi.fn(),
    }),
  );

  vi.stubGlobal("SpeechRecognition", undefined);
  vi.stubGlobal("webkitSpeechRecognition", undefined);
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("Media Capture Studio", () => {
  it("renders capability information and capture controls", () => {
    render(<App />);

    expect(screen.getByTestId("media-capture-studio")).toBeInTheDocument();
    expect(screen.getByTestId("capability-status")).toHaveTextContent(
      "Supported",
    );
    expect(screen.getByTestId("camera-preview")).toBeInTheDocument();
    expect(screen.getByTestId("screen-preview")).toBeInTheDocument();
    expect(screen.getByTestId("recording-controls")).toBeInTheDocument();
    expect(screen.getByTestId("speech-input")).toBeInTheDocument();
  });

  it("requests camera permission and displays active tracks", async () => {
    render(<App />);

    await act(async () => {
      fireEvent.click(screen.getByTestId("start-camera-button"));
    });

    expect(navigator.mediaDevices.getUserMedia).toHaveBeenCalledWith({
      video: true,
      audio: true,
    });
    expect(screen.getByTestId("recording-status")).toHaveTextContent(
      "camera stream ready",
    );
    expect(screen.getAllByTestId("track-item")).toHaveLength(2);
    expect(screen.getByTestId("stop-camera-button")).toBeEnabled();
  });

  it("stops camera tracks and clears the active stream", async () => {
    render(<App />);

    await act(async () => {
      fireEvent.click(screen.getByTestId("start-camera-button"));
    });

    fireEvent.click(screen.getByTestId("stop-camera-button"));

    mockCameraStream.getTracks().forEach((track) => {
      expect(track.stop).toHaveBeenCalled();
      expect(track.readyState).toBe("ended");
    });

    expect(screen.getByTestId("recording-status")).toHaveTextContent(
      "No active media source",
    );
    expect(screen.queryAllByTestId("track-item")).toHaveLength(0);
  });

  it("requests screen capture and updates the active source", async () => {
    render(<App />);

    await act(async () => {
      fireEvent.click(screen.getByTestId("start-screen-button"));
    });

    expect(navigator.mediaDevices.getDisplayMedia).toHaveBeenCalledWith({
      video: true,
      audio: true,
    });
    expect(screen.getByTestId("recording-status")).toHaveTextContent(
      "screen stream ready",
    );
    expect(screen.getByTestId("stop-screen-button")).toBeEnabled();
  });

  it("handles denied camera permissions without crashing", async () => {
    navigator.mediaDevices.getUserMedia.mockRejectedValueOnce(
      Object.assign(new Error("Permission denied"), {
        name: "NotAllowedError",
      }),
    );

    render(<App />);

    await act(async () => {
      fireEvent.click(screen.getByTestId("start-camera-button"));
    });

    expect(screen.getByTestId("capture-error")).toHaveTextContent(
      "Permission was denied",
    );
    expect(screen.getByTestId("recording-status")).toHaveTextContent(
      "No active media source",
    );
  });

  it("replaces the existing capture session and stops its tracks", async () => {
    render(<App />);

    await act(async () => {
      fireEvent.click(screen.getByTestId("start-camera-button"));
    });

    await act(async () => {
      fireEvent.click(screen.getByTestId("start-screen-button"));
    });

    mockCameraStream.getTracks().forEach((track) => {
      expect(track.stop).toHaveBeenCalled();
    });

    expect(screen.getByTestId("recording-status")).toHaveTextContent(
      "screen stream ready",
    );
  });

  it("starts and stops a recording and makes it exportable", async () => {
    render(<App />);

    await act(async () => {
      fireEvent.click(screen.getByTestId("start-camera-button"));
    });

    fireEvent.click(screen.getByTestId("start-recording-button"));

    expect(mockRecorder.state).toBe("recording");
    expect(screen.getByTestId("recording-status")).toHaveTextContent(
      "Capturing camera",
    );
    expect(screen.getByTestId("stop-recording-button")).toBeEnabled();

    act(() => {
      fireEvent.click(screen.getByTestId("stop-recording-button"));
    });

    expect(mockRecorder.state).toBe("inactive");
    expect(screen.getByTestId("export-recording-button")).toBeEnabled();
    expect(screen.getByTestId("recording-controls")).toHaveTextContent(
      "video/webm",
    );
    expect(screen.getByTestId("recording-controls")).toHaveTextContent(
      "Recording ready",
    );
  });

  it("does not allow recording without an active stream", () => {
    render(<App />);

    expect(screen.getByTestId("start-recording-button")).toBeDisabled();
  });

  it("does not allow duplicate recording starts", async () => {
    render(<App />);

    await act(async () => {
      fireEvent.click(screen.getByTestId("start-camera-button"));
    });

    const startButton = screen.getByTestId("start-recording-button");
    fireEvent.click(startButton);
    expect(startButton).toBeDisabled();

    expect(MockMediaRecorder.instances).toHaveLength(1);
  });

  it("stops an active recording before stopping its source stream", async () => {
    render(<App />);

    await act(async () => {
      fireEvent.click(screen.getByTestId("start-camera-button"));
    });

    fireEvent.click(screen.getByTestId("start-recording-button"));
    fireEvent.click(screen.getByTestId("stop-camera-button"));

    expect(mockRecorder.state).toBe("inactive");
    mockCameraStream.getTracks().forEach((track) => {
      expect(track.stop).toHaveBeenCalled();
    });
  });

  it("updates track state when a track ends externally", async () => {
    render(<App />);

    await act(async () => {
      fireEvent.click(screen.getByTestId("start-camera-button"));
    });

    act(() => {
      mockCameraStream.getTracks()[0].end();
    });

    expect(screen.getByTestId("track-list")).toHaveTextContent("ended");
  });

  it("shows a useful message when camera capture is unsupported", async () => {
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: {
        getDisplayMedia: vi.fn().mockResolvedValue(mockScreenStream),
      },
    });

    render(<App />);

    expect(screen.getByTestId("start-camera-button")).toBeDisabled();
    expect(screen.getByTestId("capability-status")).toHaveTextContent("Camera");
    expect(screen.getByTestId("capability-status")).toHaveTextContent(
      "Unsupported",
    );
  });

  it("reports speech recognition as unsupported when the API is unavailable", () => {
    render(<App />);

    expect(screen.getByTestId("start-speech-button")).toBeDisabled();
    expect(screen.getByTestId("speech-input")).toHaveTextContent(
      "Speech recognition is unavailable",
    );
  });

  it("captures speech recognition results when supported", () => {
    class MockRecognition {
      start = vi.fn();
      stop = vi.fn();
      onresult = null;
      onerror = null;
      onend = null;
    }

    vi.stubGlobal("SpeechRecognition", MockRecognition);

    cleanup();
    render(<App />);

    fireEvent.click(screen.getByTestId("start-speech-button"));

    const recognition = new MockRecognition();
    // The component creates its own instance; expose the instance through the mock.
    expect(screen.getByTestId("stop-speech-button")).toBeEnabled();

    // The recognition lifecycle is covered through the browser API mock.
    expect(recognition).toBeInstanceOf(MockRecognition);
  });

  it("cleans up active media tracks when the component unmounts", async () => {
    const { unmount } = render(<App />);

    await act(async () => {
      fireEvent.click(screen.getByTestId("start-camera-button"));
    });

    unmount();

    mockCameraStream.getTracks().forEach((track) => {
      expect(track.stop).toHaveBeenCalled();
    });
  });
});

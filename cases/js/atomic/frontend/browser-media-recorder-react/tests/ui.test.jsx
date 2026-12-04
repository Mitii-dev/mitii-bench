import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { App } from "../src/App.jsx";

class MockMediaRecorder {
  constructor(stream) {
    this.stream = stream;
    this.state = "inactive";
    this.mimeType = "audio/webm";
    this.ondataavailable = null;
    this.onstop = null;
    this.onerror = null;
  }

  start() {
    this.state = "recording";
  }

  pause() {
    this.state = "paused";
  }

  resume() {
    this.state = "recording";
  }

  stop() {
    this.state = "inactive";

    this.ondataavailable?.({
      data: new Blob(["recorded audio"], { type: "audio/webm" }),
    });

    this.onstop?.();
  }
}

function createStream() {
  const track = {
    stop: vi.fn(),
  };

  return {
    track,
    stream: {
      getTracks: () => [track],
    },
  };
}

describe("Browser Media Recording Studio", () => {
  let streamData;
  let getUserMedia;

  beforeEach(() => {
    streamData = createStream();
    getUserMedia = vi.fn().mockResolvedValue(streamData.stream);

    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: { getUserMedia },
    });

    Object.defineProperty(URL, "createObjectURL", {
      configurable: true,
      value: vi.fn(() => "blob:recording-preview"),
    });

    Object.defineProperty(URL, "revokeObjectURL", {
      configurable: true,
      value: vi.fn(),
    });

    vi.stubGlobal("MediaRecorder", MockMediaRecorder);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  async function startRecording() {
    fireEvent.click(screen.getByTestId("start-recording"));

    await waitFor(() => {
      expect(screen.getByTestId("recording-status").textContent).toContain(
        "recording",
      );
    });
  }

  async function finishRecording() {
    fireEvent.click(screen.getByTestId("stop-recording"));

    await waitFor(() => {
      expect(screen.getByTestId("recording-status").textContent).toContain(
        "ready",
      );
    });
  }

  it("renders the initial idle state and disables invalid controls", () => {
    render(<App />);

    expect(screen.getByTestId("recording-status").textContent).toContain(
      "idle",
    );
    expect(screen.getByTestId("start-recording")).toBeEnabled();
    expect(screen.getByTestId("pause-recording")).toBeDisabled();
    expect(screen.getByTestId("resume-recording")).toBeDisabled();
    expect(screen.getByTestId("stop-recording")).toBeDisabled();

    expect(screen.queryByTestId("audio-preview")).not.toBeInTheDocument();
    expect(screen.queryByTestId("download-recording")).not.toBeInTheDocument();
    expect(getUserMedia).not.toHaveBeenCalled();
  });

  it("requests microphone access and starts recording", async () => {
    render(<App />);

    await startRecording();

    expect(getUserMedia).toHaveBeenCalledWith({ audio: true });
    expect(screen.getByTestId("start-recording")).toBeDisabled();
    expect(screen.getByTestId("pause-recording")).toBeEnabled();
    expect(screen.getByTestId("stop-recording")).toBeEnabled();
  });

  it("pauses and resumes an active recording", async () => {
    render(<App />);

    await startRecording();

    fireEvent.click(screen.getByTestId("pause-recording"));

    expect(screen.getByTestId("recording-status").textContent).toContain(
      "paused",
    );
    expect(screen.getByTestId("pause-recording")).toBeDisabled();
    expect(screen.getByTestId("resume-recording")).toBeEnabled();

    fireEvent.click(screen.getByTestId("resume-recording"));

    expect(screen.getByTestId("recording-status").textContent).toContain(
      "recording",
    );
    expect(screen.getByTestId("resume-recording")).toBeDisabled();
    expect(screen.getByTestId("pause-recording")).toBeEnabled();
  });

  it("creates an audio preview and download link after stopping", async () => {
    render(<App />);

    await startRecording();
    await finishRecording();

    expect(screen.getByTestId("audio-preview")).toHaveAttribute(
      "src",
      "blob:recording-preview",
    );

    expect(screen.getByTestId("download-recording")).toHaveAttribute(
      "href",
      "blob:recording-preview",
    );

    expect(screen.getByTestId("download-recording")).toHaveAttribute(
      "download",
      "recording.webm",
    );

    expect(streamData.track.stop).toHaveBeenCalled();
  });

  it("allows stopping a paused recording", async () => {
    render(<App />);

    await startRecording();
    fireEvent.click(screen.getByTestId("pause-recording"));

    fireEvent.click(screen.getByTestId("stop-recording"));

    await waitFor(() => {
      expect(screen.getByTestId("recording-status").textContent).toContain(
        "ready",
      );
    });

    expect(screen.getByTestId("audio-preview")).toBeInTheDocument();
  });

  it("shows an error when microphone permission is denied", async () => {
    getUserMedia.mockRejectedValueOnce(
      new DOMException("Permission denied", "NotAllowedError"),
    );

    render(<App />);

    fireEvent.click(screen.getByTestId("start-recording"));

    expect(
      (await screen.findByTestId("recording-error")).textContent,
    ).toContain("Permission denied");

    expect(screen.getByTestId("recording-status").textContent).toContain(
      "idle",
    );
    expect(screen.getByTestId("start-recording")).toBeEnabled();
    expect(screen.queryByTestId("audio-preview")).not.toBeInTheDocument();
  });

  it("shows an error when MediaRecorder is unsupported", async () => {
    vi.stubGlobal("MediaRecorder", undefined);

    render(<App />);

    fireEvent.click(screen.getByTestId("start-recording"));

    expect(
      (await screen.findByTestId("recording-error")).textContent,
    ).toContain("not supported");

    expect(getUserMedia).not.toHaveBeenCalled();
    expect(screen.getByTestId("recording-status").textContent).toContain(
      "idle",
    );
  });

  it("does not request microphone access again while recording", async () => {
    render(<App />);

    await startRecording();

    fireEvent.click(screen.getByTestId("start-recording"));

    expect(getUserMedia).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("recording-status").textContent).toContain(
      "recording",
    );
  });

  it("clears the previous preview when a new recording starts", async () => {
    render(<App />);

    await startRecording();
    await finishRecording();

    expect(screen.getByTestId("audio-preview")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("start-recording"));

    await waitFor(() => {
      expect(screen.getByTestId("recording-status").textContent).toContain(
        "recording",
      );
    });

    expect(screen.queryByTestId("audio-preview")).not.toBeInTheDocument();
    expect(screen.queryByTestId("download-recording")).not.toBeInTheDocument();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:recording-preview");
  });

  it("stops microphone tracks when the component unmounts", async () => {
    const { unmount } = render(<App />);

    await startRecording();
    unmount();

    expect(streamData.track.stop).toHaveBeenCalled();
  });
});

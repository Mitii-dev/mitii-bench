import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "../src/App.jsx";

function createMockAudioBuffer() {
  const samples = new Float32Array([0, 0.2, -0.4, 0.6, -0.8, 1, -0.5, 0.3]);

  return {
    duration: 2,
    length: 8,
    numberOfChannels: 1,
    sampleRate: 4,
    getChannelData: vi.fn(() => samples),
  };
}

let mockBuffer;
let mockSource;

class MockAudioContext {
  constructor() {
    this.state = "running";
    this.destination = {};
    this.decodeAudioData =
      MockAudioContext.decodeMock ?? vi.fn().mockResolvedValue(mockBuffer);
    this.close = vi.fn().mockResolvedValue(undefined);
    this.resume = vi.fn().mockResolvedValue(undefined);
    this.createBufferSource = vi.fn(() => {
      mockSource = {
        buffer: null,
        connect: vi.fn(),
        disconnect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn(),
        onended: null,
      };

      return mockSource;
    });
  }
}

MockAudioContext.decodeMock = null;

beforeEach(() => {
  mockBuffer = createMockAudioBuffer();
  mockSource = null;
  vi.stubGlobal("AudioContext", MockAudioContext);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

async function uploadAudio() {
  const file = new File(["mock audio"], "sample.wav", {
    type: "audio/wav",
  });

  Object.defineProperty(file, "arrayBuffer", {
    value: vi.fn().mockResolvedValue(new ArrayBuffer(8)),
  });

  fireEvent.change(screen.getByTestId("audio-file"), {
    target: { files: [file] },
  });

  await screen.findByTestId("waveform");
}

describe("Audio Waveform Trimmer", () => {
  it("renders the upload control and disabled audio actions initially", () => {
    render(<App />);

    expect(screen.getByTestId("audio-waveform-trimmer")).toBeInTheDocument();
    expect(screen.getByTestId("audio-file")).toBeInTheDocument();
    expect(screen.getByTestId("preview-audio")).toBeDisabled();
    expect(screen.getByTestId("trim-audio")).toBeDisabled();
    expect(screen.queryByTestId("waveform")).not.toBeInTheDocument();
  });

  it("decodes an uploaded file and displays its waveform and duration", async () => {
    render(<App />);

    await uploadAudio();

    expect(screen.getByTestId("waveform")).toBeInTheDocument();
    expect(screen.getByTestId("audio-duration")).toHaveTextContent("2.00s");
    expect(screen.getByTestId("preview-audio")).toBeEnabled();
    expect(screen.getByTestId("trim-audio")).toBeEnabled();
  });

  it("updates the selected range when the start time changes", async () => {
    render(<App />);
    await uploadAudio();

    fireEvent.change(screen.getByTestId("selection-start"), {
      target: { value: "0.50" },
    });

    expect(screen.getByTestId("selection-start")).toHaveValue(0.5);
    expect(screen.getByTestId("selected-range")).toHaveTextContent(
      "Selection: 0.50s – 2.00s",
    );
  });

  it("updates the selected range when the end time changes", async () => {
    render(<App />);
    await uploadAudio();

    fireEvent.change(screen.getByTestId("selection-end"), {
      target: { value: "1.25" },
    });

    expect(screen.getByTestId("selection-end")).toHaveValue(1.25);
    expect(screen.getByTestId("selected-range")).toHaveTextContent(
      "Selection: 0.00s – 1.25s",
    );
  });

  it("previews only the selected audio segment", async () => {
    const user = userEvent.setup();
    render(<App />);
    await uploadAudio();

    fireEvent.change(screen.getByTestId("selection-start"), {
      target: { value: "0.50" },
    });

    fireEvent.change(screen.getByTestId("selection-end"), {
      target: { value: "1.50" },
    });

    await user.click(screen.getByTestId("preview-audio"));

    expect(mockSource.start).toHaveBeenCalledWith(0, 0.5, 1);
    expect(screen.getByTestId("playback-status")).toHaveTextContent(
      "Previewing selection",
    );
    expect(screen.getByTestId("stop-audio")).toBeEnabled();
  });

  it("stops active preview playback", async () => {
    const user = userEvent.setup();
    render(<App />);
    await uploadAudio();

    await user.click(screen.getByTestId("preview-audio"));
    await user.click(screen.getByTestId("stop-audio"));

    expect(mockSource.stop).toHaveBeenCalled();
    expect(screen.getByTestId("playback-status")).toHaveTextContent(
      "Playback stopped",
    );
  });

  it("shows an error when audio decoding fails", async () => {
    MockAudioContext.decodeMock = vi
      .fn()
      .mockRejectedValue(new Error("Unsupported audio format"));

    render(<App />);

    const file = new File(["invalid"], "invalid.wav", {
      type: "audio/wav",
    });

    Object.defineProperty(file, "arrayBuffer", {
      value: vi.fn().mockResolvedValue(new ArrayBuffer(8)),
    });

    fireEvent.change(screen.getByTestId("audio-file"), {
      target: { files: [file] },
    });

    await waitFor(() => {
      expect(screen.getByTestId("audio-error")).toHaveTextContent(
        "Unsupported audio format",
      );
    });

    expect(screen.getByTestId("preview-audio")).toBeDisabled();
    expect(screen.getByTestId("trim-audio")).toBeDisabled();
  });
});

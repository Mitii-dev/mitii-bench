import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "../src/App.jsx";

function setupAudio() {
  const audio = document.querySelector("audio");

  Object.defineProperty(audio, "duration", {
    configurable: true,
    value: 240,
  });

  fireEvent.loadedMetadata(audio);
  return audio;
}

describe("Audio Player", () => {
  beforeEach(() => {
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
    vi.spyOn(HTMLMediaElement.prototype, "load").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders the player and its primary controls", () => {
    render(<App />);

    expect(screen.getByTestId("audio-player")).toBeInTheDocument();
    expect(screen.getByTestId("play-pause")).toBeInTheDocument();
    expect(screen.getByTestId("waveform")).toBeInTheDocument();
    expect(screen.getByTestId("queue")).toBeInTheDocument();
    expect(screen.getByTestId("transcript")).toBeInTheDocument();
  });

  it("starts playback when the play button is clicked", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByTestId("play-pause"));

    expect(HTMLMediaElement.prototype.play).toHaveBeenCalled();
    expect(screen.getByTestId("play-pause")).toHaveTextContent("Pause");
  });

  it("switches playlists and displays their tracks", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.selectOptions(screen.getByTestId("playlist-selector"), "energy");

    expect(
      screen.getByRole("button", { name: "Play Electric Horizon" }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("button", { name: "Play Golden Hour" }),
    ).toBeInTheDocument();
  });

  it("allows a track to be added to and removed from the queue", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.selectOptions(screen.getByTestId("playlist-selector"), "energy");

    await user.click(
      screen.getByRole("button", {
        name: "Add Electric Horizon to queue",
      }),
    );

    expect(screen.getByTestId("queue")).toHaveTextContent("Electric Horizon");

    await user.click(
      screen.getByRole("button", {
        name: "Remove Electric Horizon from queue",
      }),
    );

    expect(screen.getByTestId("queue")).not.toHaveTextContent(
      "Electric Horizon",
    );
  });

  it("supports clearing the queue", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByTestId("clear-queue"));

    expect(screen.getByTestId("queue")).toHaveTextContent(
      "Your queue is empty.",
    );
  });

  it("toggles shuffle and repeat modes", async () => {
    const user = userEvent.setup();
    render(<App />);

    const shuffleButton = screen.getByTestId("shuffle-toggle");
    const repeatButton = screen.getByTestId("repeat-toggle");

    await user.click(shuffleButton);
    expect(shuffleButton).toHaveAttribute("aria-pressed", "true");

    await user.click(repeatButton);
    expect(repeatButton).toHaveTextContent("all");

    await user.click(repeatButton);
    expect(repeatButton).toHaveTextContent("one");

    await user.click(repeatButton);
    expect(repeatButton).toHaveTextContent("off");
  });

  it("updates the playback rate when speed changes", async () => {
    const user = userEvent.setup();
    render(<App />);

    const audio = document.querySelector("audio");

    await user.selectOptions(screen.getByTestId("playback-speed"), "1.5");

    expect(audio.playbackRate).toBe(1.5);
  });

  it("seeks to a selected transcript timestamp", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: "Play Ocean Waves" }));

    const audio = setupAudio();

    await user.click(
      screen.getByRole("button", {
        name: /Waves are moving slowly/i,
      }),
    );

    expect(audio.currentTime).toBe(40);
  });

  it("allows seeking through the waveform", () => {
    render(<App />);
    const audio = setupAudio();

    fireEvent.click(screen.getByRole("button", { name: "Seek to 51%" }));

    expect(audio.currentTime).toBeGreaterThan(100);
  });

  it("displays an error and provides a retry action", () => {
    render(<App />);

    const audio = document.querySelector("audio");
    fireEvent.error(audio);

    expect(screen.getByTestId("playback-status")).toHaveTextContent(
      /unable to load/i,
    );

    expect(screen.getByTestId("retry-playback")).toBeInTheDocument();
  });

  it("supports transcript visibility toggling", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: "Hide" }));

    expect(screen.queryByTestId("transcript")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Show" }));

    expect(screen.getByTestId("transcript")).toBeInTheDocument();
  });
});

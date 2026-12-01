import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "../src/App.jsx";

function setupVideo() {
  const video = screen.getByTestId("video-element");

  Object.defineProperty(video, "duration", {
    configurable: true,
    value: 120,
  });

  Object.defineProperty(video, "currentTime", {
    configurable: true,
    writable: true,
    value: 0,
  });

  fireEvent.loadedMetadata(video);
  return video;
}

describe("Video Player", () => {
  beforeEach(() => {
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
    vi.spyOn(HTMLMediaElement.prototype, "load").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders the player and primary controls", () => {
    render(<App />);

    expect(screen.getByTestId("video-player")).toBeInTheDocument();
    expect(screen.getByTestId("video-element")).toBeInTheDocument();
    expect(screen.getByTestId("play-pause")).toBeInTheDocument();
    expect(screen.getByTestId("seek-bar")).toBeInTheDocument();
    expect(screen.getByTestId("captions-toggle")).toBeInTheDocument();
    expect(screen.getByTestId("transcript")).toBeInTheDocument();
  });

  it("starts and pauses playback", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByTestId("play-pause"));
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalled();
    expect(screen.getByTestId("play-pause")).toHaveTextContent("Pause");

    await user.click(screen.getByTestId("play-pause"));
    expect(HTMLMediaElement.prototype.pause).toHaveBeenCalled();
  });

  it("updates playback speed", async () => {
    const user = userEvent.setup();
    render(<App />);
    const video = screen.getByTestId("video-element");

    await user.selectOptions(screen.getByTestId("playback-speed"), "1.5");

    expect(video.playbackRate).toBe(1.5);
  });

  it("seeks using the seek bar", () => {
    render(<App />);
    const video = setupVideo();

    fireEvent.change(screen.getByTestId("seek-bar"), {
      target: { value: "50" },
    });

    expect(video.currentTime).toBe(50);
  });

  it("synchronizes captions with playback time", () => {
    render(<App />);
    const video = setupVideo();

    video.currentTime = 10;
    fireEvent.timeUpdate(video);

    expect(screen.getByTestId("captions")).toHaveTextContent(
      "We follow the road into the mountains.",
    );
  });

  it("toggles captions visibility", async () => {
    const user = userEvent.setup();
    render(<App />);
    const video = setupVideo();

    video.currentTime = 10;
    fireEvent.timeUpdate(video);

    await user.click(screen.getByTestId("captions-toggle"));
    expect(screen.queryByTestId("captions")).not.toBeInTheDocument();

    await user.click(screen.getByTestId("captions-toggle"));
    expect(screen.getByTestId("captions")).toBeInTheDocument();
  });

  it("seeks when a transcript segment is selected", async () => {
    const user = userEvent.setup();
    render(<App />);
    const video = setupVideo();

    await user.click(
      screen.getByRole("button", {
        name: /0:30 The path becomes steeper/i,
      }),
    );

    expect(video.currentTime).toBe(30);
  });

  it("highlights the transcript segment matching the current time", () => {
    render(<App />);
    const video = setupVideo();

    video.currentTime = 35;
    fireEvent.timeUpdate(video);

    expect(
      screen.getByRole("button", {
        name: /0:30 The path becomes steeper/i,
      }),
    ).toHaveAttribute("aria-current", "true");
  });

  it("toggles transcript visibility", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByTestId("transcript-toggle"));
    expect(screen.queryByTestId("transcript")).not.toBeInTheDocument();

    await user.click(screen.getByTestId("transcript-toggle"));
    expect(screen.getByTestId("transcript")).toBeInTheDocument();
  });

  it("supports keyboard seeking and mute shortcuts", () => {
    render(<App />);
    const player = screen.getByTestId("video-player");
    const video = setupVideo();

    fireEvent.keyDown(player, { key: "ArrowRight" });
    expect(video.currentTime).toBe(5);

    fireEvent.keyDown(player, { key: "ArrowLeft" });
    expect(video.currentTime).toBe(0);

    fireEvent.keyDown(player, { key: "m" });
    expect(screen.getByTestId("mute-toggle")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("does not intercept keyboard shortcuts from form controls", () => {
    render(<App />);
    const video = setupVideo();
    const speed = screen.getByTestId("playback-speed");

    fireEvent.keyDown(speed, { key: "ArrowRight" });

    expect(video.currentTime).toBe(0);
  });

  it("shows a playback error and provides a retry action", () => {
    render(<App />);
    const video = screen.getByTestId("video-element");

    fireEvent.error(video);

    expect(screen.getByTestId("playback-status")).toHaveTextContent(
      /unable to load this video/i,
    );
    expect(screen.getByTestId("retry-playback")).toBeInTheDocument();
  });
});

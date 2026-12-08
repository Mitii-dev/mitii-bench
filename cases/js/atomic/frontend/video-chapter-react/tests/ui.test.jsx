import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "../src/App.jsx";

let objectUrlCounter = 0;

async function uploadVideo() {
  const file = new File(["video content"], "demo.mp4", {
    type: "video/mp4",
  });

  fireEvent.change(screen.getByTestId("video-file"), {
    target: { files: [file] },
  });

  const video = await screen.findByTestId("video-preview");

  Object.defineProperty(video, "duration", {
    configurable: true,
    value: 120,
  });

  fireEvent.loadedMetadata(video);

  expect(screen.getByTestId("video-duration")).toHaveTextContent("02:00");

  return video;
}

async function addChapter(user, title, timestamp) {
  await user.type(screen.getByTestId("chapter-title"), title);
  await user.type(screen.getByTestId("chapter-timestamp"), String(timestamp));
  await user.click(screen.getByTestId("add-chapter"));
}

describe("Video Chapter Marker Editor", () => {
  beforeEach(() => {
    objectUrlCounter = 0;

    Object.defineProperty(URL, "createObjectURL", {
      configurable: true,
      value: vi.fn(() => `blob:mock-video-${++objectUrlCounter}`),
    });

    Object.defineProperty(URL, "revokeObjectURL", {
      configurable: true,
      value: vi.fn(),
    });
  });

  afterEach(() => {
    cleanup();
    delete URL.createObjectURL;
    delete URL.revokeObjectURL;
    vi.restoreAllMocks();
  });

  it("renders the video upload and empty chapter state", () => {
    render(<App />);

    expect(screen.getByTestId("video-chapter-editor")).toBeInTheDocument();
    expect(screen.getByTestId("video-file")).toBeInTheDocument();
    expect(screen.getByTestId("chapter-list")).toHaveTextContent(
      "No chapters yet",
    );
    expect(screen.getByTestId("export-chapters")).toBeDisabled();
  });

  it("loads a video and reads its duration", async () => {
    render(<App />);

    await uploadVideo();

    expect(screen.getByTestId("video-preview")).toBeInTheDocument();
    expect(screen.getByTestId("video-duration")).toHaveTextContent("02:00");
  });

  it("adds a chapter with a timestamp and title", async () => {
    const user = userEvent.setup();
    render(<App />);
    await uploadVideo();

    await addChapter(user, "Introduction", 0);

    const chapter = screen.getByTestId("chapter-item");

    expect(chapter).toHaveTextContent("00:00");
    expect(chapter).toHaveTextContent("Introduction");
  });

  it("rejects a chapter timestamp outside the video duration", async () => {
    const user = userEvent.setup();
    render(<App />);
    await uploadVideo();

    await addChapter(user, "Invalid chapter", 120);

    expect(screen.getByTestId("chapter-error")).toHaveTextContent(
      "Timestamp must be earlier than the video duration",
    );
    expect(screen.queryByTestId("chapter-item")).not.toBeInTheDocument();
  });

  it("rejects duplicate chapter timestamps", async () => {
    const user = userEvent.setup();
    render(<App />);
    await uploadVideo();

    await addChapter(user, "Introduction", 0);
    await addChapter(user, "Duplicate", 0);

    expect(screen.getByTestId("chapter-error")).toHaveTextContent(
      "A chapter already exists at this timestamp",
    );
    expect(screen.getAllByTestId("chapter-item")).toHaveLength(1);
  });

  it("edits an existing chapter", async () => {
    const user = userEvent.setup();
    render(<App />);
    await uploadVideo();

    await addChapter(user, "Introduction", 0);

    await user.click(screen.getByRole("button", { name: "Edit Introduction" }));

    const titleInput = screen.getByTestId("chapter-title");
    await user.clear(titleInput);
    await user.type(titleInput, "Opening");

    await user.click(screen.getByTestId("save-chapter"));

    expect(screen.getByTestId("chapter-item")).toHaveTextContent("Opening");
    expect(screen.queryByTestId("chapter-error")).not.toBeInTheDocument();
  });

  it("deletes a chapter", async () => {
    const user = userEvent.setup();
    render(<App />);
    await uploadVideo();

    await addChapter(user, "Introduction", 0);

    await user.click(
      screen.getByRole("button", { name: "Delete Introduction" }),
    );

    expect(screen.queryByTestId("chapter-item")).not.toBeInTheDocument();
  });

  it("reorders chapters and prevents export in invalid timestamp order", async () => {
    const user = userEvent.setup();
    render(<App />);
    await uploadVideo();

    await addChapter(user, "Introduction", 0);
    await addChapter(user, "Main section", 30);

    const items = screen.getAllByTestId("chapter-item");

    await user.click(within(items[1]).getByTestId("move-chapter-up"));

    expect(screen.getAllByTestId("chapter-item")[0]).toHaveTextContent(
      "Main section",
    );

    expect(screen.getByTestId("export-chapters")).toBeDisabled();
    expect(screen.getByRole("status")).toHaveTextContent(
      "Chapters must be ordered by increasing timestamp",
    );

    const reorderedItems = screen.getAllByTestId("chapter-item");

    await user.click(
      within(reorderedItems[0]).getByTestId("move-chapter-down"),
    );

    expect(screen.getByTestId("export-chapters")).toBeEnabled();
  });

  it("allows export only when chapters are valid", async () => {
    const user = userEvent.setup();
    render(<App />);
    await uploadVideo();

    await addChapter(user, "Introduction", 0);

    expect(screen.getByTestId("export-chapters")).toBeEnabled();

    await addChapter(user, "Next section", 45);

    expect(screen.getByTestId("export-chapters")).toBeEnabled();
  });

  it("resets chapters when another video is loaded", async () => {
    const user = userEvent.setup();
    render(<App />);
    await uploadVideo();

    await addChapter(user, "Introduction", 0);

    const replacement = new File(["replacement"], "replacement.mp4", {
      type: "video/mp4",
    });

    fireEvent.change(screen.getByTestId("video-file"), {
      target: { files: [replacement] },
    });

    expect(screen.queryByTestId("chapter-item")).not.toBeInTheDocument();
    expect(screen.getByTestId("video-duration")).toHaveTextContent("--:--");
    expect(URL.revokeObjectURL).toHaveBeenCalled();
  });
});

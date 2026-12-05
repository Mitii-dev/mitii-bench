import { afterEach, describe, expect, it } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "../src/App.jsx";

afterEach(() => {
  cleanup();
});

function changeInput(testId, value) {
  fireEvent.change(screen.getByTestId(testId), {
    target: { value },
  });
}

async function analyze(user) {
  await user.click(screen.getByTestId("analyze-release"));
}

describe("Semantic Release Planner", () => {
  it("renders the release configuration", () => {
    render(<App />);

    expect(screen.getByTestId("semantic-release-planner")).toBeInTheDocument();
    expect(screen.getByTestId("current-version")).toHaveValue("1.4.2");
    expect(screen.getByTestId("commit-input")).toBeInTheDocument();
  });

  it("recommends a minor release when a feature is present", async () => {
    const user = userEvent.setup();
    render(<App />);

    changeInput("current-version", "1.4.2");
    changeInput(
      "commit-input",
      "feat(auth): add OAuth login\n\nfix(api): handle expired sessions",
    );

    await analyze(user);

    expect(screen.getByTestId("recommended-version")).toHaveTextContent(
      "1.5.0",
    );
    expect(screen.getByTestId("version-increment")).toHaveTextContent("minor");
    expect(screen.getByTestId("recognized-commit-count")).toHaveTextContent(
      "2 recognized commits",
    );
  });

  it("recommends a patch release for fixes and performance improvements", async () => {
    const user = userEvent.setup();
    render(<App />);

    changeInput("current-version", "2.3.4");
    changeInput(
      "commit-input",
      "fix(api): handle expired sessions\n\nperf(search): optimize filtering",
    );

    await analyze(user);

    expect(screen.getByTestId("recommended-version")).toHaveTextContent(
      "2.3.5",
    );
    expect(screen.getByTestId("version-increment")).toHaveTextContent("patch");
  });

  it("prioritizes breaking changes over feature commits", async () => {
    const user = userEvent.setup();
    render(<App />);

    changeInput("current-version", "1.9.4");
    changeInput(
      "commit-input",
      "feat(api): add new endpoint\n\nrefactor(core)!: replace public interface",
    );

    await analyze(user);

    expect(screen.getByTestId("recommended-version")).toHaveTextContent(
      "2.0.0",
    );
    expect(screen.getByTestId("version-increment")).toHaveTextContent("major");
  });

  it("detects breaking changes from commit footers", async () => {
    const user = userEvent.setup();
    render(<App />);

    changeInput("current-version", "3.2.1");
    changeInput(
      "commit-input",
      "feat(api): change response format\n\nBREAKING CHANGE: response fields have changed",
    );

    await analyze(user);

    expect(screen.getByTestId("recommended-version")).toHaveTextContent(
      "4.0.0",
    );
    expect(screen.getByTestId("version-increment")).toHaveTextContent("major");
  });

  it("generates categorized release notes", async () => {
    const user = userEvent.setup();
    render(<App />);

    changeInput(
      "commit-input",
      [
        "feat(auth): add OAuth login",
        "",
        "fix(api): handle expired sessions",
        "",
        "perf(search): optimize filtering",
        "",
        "docs: update installation guide",
      ].join("\n"),
    );

    await analyze(user);

    const categories = screen.getAllByTestId("release-category");

    expect(categories).toHaveLength(4);
    expect(screen.getByTestId("release-notes")).toHaveTextContent("Features");
    expect(screen.getByTestId("release-notes")).toHaveTextContent("Bug Fixes");
    expect(screen.getByTestId("release-notes")).toHaveTextContent(
      "Performance Improvements",
    );
    expect(screen.getByTestId("release-notes")).toHaveTextContent(
      "Other Changes",
    );

    expect(screen.getAllByTestId("release-commit")).toHaveLength(4);
  });

  it("keeps the current version when commits do not require a release", async () => {
    const user = userEvent.setup();
    render(<App />);

    changeInput("current-version", "1.2.3");
    changeInput(
      "commit-input",
      "docs: update readme\n\nchore: refresh dependencies",
    );

    await analyze(user);

    expect(screen.getByTestId("recommended-version")).toHaveTextContent(
      "1.2.3",
    );
    expect(screen.getByTestId("version-increment")).toHaveTextContent("none");
    expect(screen.getByTestId("no-release")).toBeInTheDocument();
  });

  it("accepts a version prefixed with v", async () => {
    const user = userEvent.setup();
    render(<App />);

    changeInput("current-version", "v2.0.0");
    changeInput("commit-input", "feat(ui): add a new panel");

    await analyze(user);

    expect(screen.getByTestId("recommended-version")).toHaveTextContent(
      "2.0.0",
    );
  });

  it("rejects invalid semantic versions", async () => {
    const user = userEvent.setup();
    render(<App />);

    changeInput("current-version", "1.2");
    await analyze(user);

    expect(screen.getByTestId("release-error")).toHaveTextContent(
      "MAJOR.MINOR.PATCH",
    );
    expect(screen.queryByTestId("recommended-version")).not.toBeInTheDocument();
  });

  it("reports when no valid Conventional Commits are supplied", async () => {
    const user = userEvent.setup();
    render(<App />);

    changeInput(
      "commit-input",
      "this is not a conventional commit\n\ninvalid header",
    );

    await analyze(user);

    expect(screen.getByTestId("release-error")).toHaveTextContent(
      "No valid Conventional Commits found",
    );
  });

  it("ignores malformed entries while analyzing valid commits", async () => {
    const user = userEvent.setup();
    render(<App />);

    changeInput(
      "commit-input",
      "not a valid commit\n\nfix(api): handle null response",
    );

    await analyze(user);

    expect(screen.getByTestId("recognized-commit-count")).toHaveTextContent(
      "1 recognized commit",
    );
    expect(screen.getByTestId("recommended-version")).toHaveTextContent(
      "1.4.3",
    );
    expect(screen.getAllByTestId("release-commit")).toHaveLength(1);
  });

  it("replaces previous results when inputs are re-analyzed", async () => {
    const user = userEvent.setup();
    render(<App />);

    changeInput("commit-input", "feat(api): add endpoint");
    await analyze(user);

    expect(screen.getByTestId("recommended-version")).toHaveTextContent(
      "1.5.0",
    );

    changeInput("commit-input", "fix(api): handle null response");
    await analyze(user);

    expect(screen.getByTestId("recommended-version")).toHaveTextContent(
      "1.4.3",
    );
    expect(screen.getByTestId("release-notes")).not.toHaveTextContent(
      "add endpoint",
    );
  });
});

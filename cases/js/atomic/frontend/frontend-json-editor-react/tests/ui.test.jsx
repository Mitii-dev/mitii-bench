import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { App } from "../src/App.jsx";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("JSON Editor", () => {
  it("renders the editor and its main controls", () => {
    render(<App />);

    expect(screen.getByTestId("json-editor")).toBeInTheDocument();
    expect(screen.getByTestId("text-view-button")).toBeInTheDocument();
    expect(screen.getByTestId("tree-view-button")).toBeInTheDocument();
    expect(screen.getByTestId("format-button")).toBeInTheDocument();
    expect(screen.getByTestId("schema-editor")).toBeInTheDocument();
    expect(screen.getByTestId("search-input")).toBeInTheDocument();
  });

  it("formats valid JSON with indentation", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("json-editor"), {
      target: { value: '{"name":"Ada","settings":{"enabled":true}}' },
    });

    fireEvent.click(screen.getByTestId("format-button"));

    expect(screen.getByTestId("json-editor").value).toBe(
      JSON.stringify({ name: "Ada", settings: { enabled: true } }, null, 2),
    );
  });

  it("reports invalid JSON with a useful location", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("json-editor"), {
      target: { value: '{\n  "name": "Ada",\n  "age": }' },
    });

    expect(screen.getByTestId("validation-status")).toHaveTextContent(
      "Invalid JSON",
    );
    expect(screen.getByTestId("error-location")).toBeInTheDocument();
    expect(screen.getByTestId("error-location")).toHaveTextContent(/line/i);
  });

  it("keeps invalid text editable and disables tree and export", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("json-editor"), {
      target: { value: '{"unfinished":' },
    });

    expect(screen.getByTestId("json-editor")).toHaveValue('{"unfinished":');
    expect(screen.getByTestId("tree-view-button")).toBeDisabled();
    expect(screen.getByTestId("export-button")).toBeDisabled();
  });

  it("switches to tree view for valid JSON", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("tree-view-button"));

    expect(screen.getByTestId("tree-view")).toBeInTheDocument();
    expect(screen.getByLabelText("Edit $.name")).toBeInTheDocument();
    expect(
      screen.getByLabelText("Edit $.settings.retries"),
    ).toBeInTheDocument();
  });

  it("edits a nested string value from tree view", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("tree-view-button"));

    fireEvent.change(screen.getByLabelText("Edit $.settings.theme"), {
      target: { value: "light" },
    });

    expect(screen.getByLabelText("Edit $.settings.theme")).toHaveValue("light");

    fireEvent.click(screen.getByTestId("text-view-button"));

    expect(screen.getByTestId("json-editor").value).toContain(
      '"theme": "light"',
    );
  });

  it("preserves number and boolean types when editing the tree", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("tree-view-button"));

    fireEvent.change(screen.getByLabelText("Edit $.settings.retries"), {
      target: { value: "5" },
    });

    fireEvent.click(screen.getByTestId("text-view-button"));

    expect(
      JSON.parse(screen.getByTestId("json-editor").value).settings.retries,
    ).toBe(5);

    fireEvent.click(screen.getByTestId("tree-view-button"));

    fireEvent.click(screen.getByLabelText("Edit $.active"));

    fireEvent.click(screen.getByTestId("text-view-button"));

    expect(JSON.parse(screen.getByTestId("json-editor").value).active).toBe(
      false,
    );
  });

  it("validates required properties and property types against the schema", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("json-editor"), {
      target: { value: '{"version":"wrong"}' },
    });

    fireEvent.change(screen.getByTestId("schema-editor"), {
      target: {
        value: JSON.stringify({
          type: "object",
          required: ["name"],
          properties: {
            version: { type: "number" },
          },
        }),
      },
    });

    expect(screen.getByTestId("validation-status")).toHaveTextContent(
      "schema issue",
    );
    expect(screen.getByTestId("schema-errors")).toHaveTextContent("$.name");
    expect(screen.getByTestId("schema-errors")).toHaveTextContent("$.version");
  });

  it("reports malformed schema JSON", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("schema-editor"), {
      target: { value: '{"type":' },
    });

    expect(screen.getByTestId("validation-status")).toHaveTextContent(
      "Invalid schema",
    );
    expect(screen.getByText(/Invalid schema:/)).toBeInTheDocument();
  });

  it("searches recursively through keys and values", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("search-input"), {
      target: { value: "theme" },
    });

    expect(screen.getByTestId("search-results")).toHaveTextContent(
      "$.settings.theme",
    );

    fireEvent.change(screen.getByTestId("search-input"), {
      target: { value: "benchmark" },
    });

    expect(screen.getByTestId("search-results")).toHaveTextContent("$.tags[0]");
  });

  it("shows an empty search result when there are no matches", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("search-input"), {
      target: { value: "not-a-real-value" },
    });

    expect(screen.getByTestId("search-results")).toHaveTextContent(
      "No matches found",
    );
  });

  it("undoes and redoes document changes", () => {
    render(<App />);

    const editor = screen.getByTestId("json-editor");
    const original = editor.value;

    fireEvent.change(editor, {
      target: { value: '{"name":"Changed"}' },
    });

    expect(editor).toHaveValue('{"name":"Changed"}');
    expect(screen.getByTestId("undo-button")).toBeEnabled();

    fireEvent.click(screen.getByTestId("undo-button"));
    expect(editor).toHaveValue(original);

    fireEvent.click(screen.getByTestId("redo-button"));
    expect(editor).toHaveValue('{"name":"Changed"}');
  });

  it("disables undo and redo when their histories are empty", () => {
    render(<App />);

    expect(screen.getByTestId("undo-button")).toBeDisabled();
    expect(screen.getByTestId("redo-button")).toBeDisabled();
  });

  it("imports a valid JSON file", async () => {
    render(<App />);

    const file = new File(['{"imported":true,"count":4}'], "sample.json", {
      type: "application/json",
    });

    fireEvent.change(screen.getByTestId("import-input"), {
      target: { files: [file] },
    });

    await waitFor(() => {
      expect(screen.getByTestId("json-editor")).toHaveValue(
        JSON.stringify({ imported: true, count: 4 }, null, 2),
      );
    });

    expect(screen.getByTestId("import-error")).toHaveTextContent(
      "No import errors",
    );
  });

  it("rejects an invalid imported file without replacing the document", async () => {
    render(<App />);

    const editor = screen.getByTestId("json-editor");
    const original = editor.value;
    const file = new File(["{invalid"], "broken.json", {
      type: "application/json",
    });

    fireEvent.change(screen.getByTestId("import-input"), {
      target: { files: [file] },
    });

    await waitFor(() => {
      expect(screen.getByTestId("import-error")).not.toHaveTextContent(
        "No import errors",
      );
    });

    expect(editor).toHaveValue(original);
  });

  it("exports valid JSON as a downloadable document", () => {
    const createObjectURL = vi.fn(() => "blob:test-json");
    const revokeObjectURL = vi.fn();

    vi.stubGlobal("URL", {
      ...URL,
      createObjectURL,
      revokeObjectURL,
    });

    render(<App />);

    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => {});

    fireEvent.click(screen.getByTestId("export-button"));

    expect(createObjectURL).toHaveBeenCalledOnce();
    expect(clickSpy).toHaveBeenCalledOnce();
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:test-json");
  });
});

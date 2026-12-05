import { describe, expect, it } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { App } from "../src/App.jsx";

const SIMPLE_SCHEMA = `syntax = "proto3";

message User {
  int32 id = 1;
  string name = 2;
  bool active = 3;
}`;

function setValue(testId, value) {
  fireEvent.change(screen.getByTestId(testId), {
    target: { value },
  });
}

describe("Protocol Buffer Message Inspector", () => {
  it("renders the inspector and inspects field wire types", () => {
    render(<App />);

    expect(
      screen.getByTestId("protobuf-message-inspector"),
    ).toBeInTheDocument();

    const fields = screen.getByTestId("field-wire-types");

    expect(within(fields).getByText("User")).toBeInTheDocument();
    expect(within(fields).getAllByText("Varint (0)")).toHaveLength(3);
    expect(within(fields).getAllByText("Length-delimited (2)")).toHaveLength(2);
    expect(within(fields).getByText("64-bit (1)")).toBeInTheDocument();
  });

  it("encodes a JSON payload into the expected protobuf bytes", () => {
    render(<App />);

    setValue("schema-input", SIMPLE_SCHEMA);
    fireEvent.click(screen.getByTestId("inspect-schema"));

    setValue("payload-input", JSON.stringify({ id: 150, name: "A" }));
    fireEvent.click(screen.getByTestId("encode-payload"));

    expect(screen.getByTestId("encoded-hex")).toHaveTextContent(
      "08 96 01 12 01 41",
    );
    expect(screen.getByTestId("encoded-base64")).toHaveTextContent("CJYBEgFB");
  });

  it("decodes protobuf bytes into JSON", () => {
    render(<App />);

    setValue("schema-input", SIMPLE_SCHEMA);
    fireEvent.click(screen.getByTestId("inspect-schema"));

    setValue("decode-input", "CJYBEgFB");
    fireEvent.click(screen.getByTestId("decode-payload"));

    expect(screen.getByTestId("decoded-output")).toHaveTextContent('"id": 150');
    expect(screen.getByTestId("decoded-output")).toHaveTextContent(
      '"name": "A"',
    );
  });

  it("reports duplicate field numbers", () => {
    render(<App />);

    setValue("schema-input", "message User { int32 id = 1; string name = 1; }");
    fireEvent.click(screen.getByTestId("inspect-schema"));

    expect(screen.getByTestId("schema-error")).toHaveTextContent(
      "Duplicate field number 1",
    );
    expect(screen.queryByTestId("field-wire-types")).not.toBeInTheDocument();
  });

  it("reports unsupported field types", () => {
    render(<App />);

    setValue("schema-input", "message User { Address address = 1; }");
    fireEvent.click(screen.getByTestId("inspect-schema"));

    expect(screen.getByTestId("schema-error")).toHaveTextContent(
      'Unsupported field type "Address"',
    );
  });

  it("rejects an unknown JSON payload field", () => {
    render(<App />);

    setValue("schema-input", SIMPLE_SCHEMA);
    fireEvent.click(screen.getByTestId("inspect-schema"));

    setValue("payload-input", JSON.stringify({ id: 1, extra: "value" }));
    fireEvent.click(screen.getByTestId("encode-payload"));

    expect(screen.getByTestId("operation-error")).toHaveTextContent(
      'Unknown payload field "extra"',
    );
    expect(screen.queryByTestId("encoded-output")).not.toBeInTheDocument();
  });

  it("rejects malformed base64 input", () => {
    render(<App />);

    setValue("schema-input", SIMPLE_SCHEMA);
    fireEvent.click(screen.getByTestId("inspect-schema"));

    setValue("decode-input", "not base64!");
    fireEvent.click(screen.getByTestId("decode-payload"));

    expect(screen.getByTestId("operation-error")).toHaveTextContent(
      "Enter valid base64 data",
    );
    expect(screen.queryByTestId("decoded-output")).not.toBeInTheDocument();
  });

  it("rejects a known field with an incompatible wire type", () => {
    render(<App />);

    setValue("schema-input", SIMPLE_SCHEMA);
    fireEvent.click(screen.getByTestId("inspect-schema"));

    // Field 1 (id) is declared as varint, but this tag declares wire type 2.
    setValue("decode-input", "CgA=");
    fireEvent.click(screen.getByTestId("decode-payload"));

    expect(screen.getByTestId("operation-error")).toHaveTextContent(
      'Wire type mismatch for field "id"',
    );
  });

  it("round-trips zigzag integers and booleans", () => {
    render(<App />);

    setValue(
      "schema-input",
      "message Metrics { sint32 delta = 1; bool enabled = 2; }",
    );
    fireEvent.click(screen.getByTestId("inspect-schema"));

    setValue("payload-input", JSON.stringify({ delta: -12, enabled: true }));
    fireEvent.click(screen.getByTestId("encode-payload"));

    const base64 = screen.getByTestId("encoded-base64").textContent;
    setValue("decode-input", base64);
    fireEvent.click(screen.getByTestId("decode-payload"));

    expect(screen.getByTestId("decoded-output")).toHaveTextContent(
      '"delta": -12',
    );
    expect(screen.getByTestId("decoded-output")).toHaveTextContent(
      '"enabled": true',
    );
  });
});

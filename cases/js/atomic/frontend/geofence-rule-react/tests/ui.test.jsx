import React from "react";
import { afterEach, describe, expect, it } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { App } from "../src/App.jsx";

afterEach(() => {
  cleanup();
});

function addCircle(name = "Office Zone") {
  fireEvent.change(screen.getByTestId("geofence-name"), {
    target: { value: name },
  });

  fireEvent.change(screen.getByTestId("circle-latitude"), {
    target: { value: "0" },
  });

  fireEvent.change(screen.getByTestId("circle-longitude"), {
    target: { value: "0" },
  });

  fireEvent.change(screen.getByTestId("circle-radius"), {
    target: { value: "1000" },
  });

  fireEvent.click(screen.getByTestId("add-geofence"));
}

function addPolygon(name = "Campus Zone") {
  fireEvent.change(screen.getByTestId("geofence-name"), {
    target: { value: name },
  });

  fireEvent.change(screen.getByTestId("geofence-shape"), {
    target: { value: "polygon" },
  });

  fireEvent.change(screen.getByTestId("polygon-coordinates"), {
    target: {
      value: "0,0\n0,2\n2,2\n2,0",
    },
  });

  fireEvent.click(screen.getByTestId("add-geofence"));
}

describe("Geofence Rule Builder", () => {
  it("renders the geofence builder and its main sections", () => {
    render(<App />);

    expect(screen.getByTestId("geofence-builder")).toBeTruthy();
    expect(screen.getByTestId("geofence-list")).toBeTruthy();
    expect(screen.getByTestId("event-log")).toBeTruthy();
    expect(screen.getByTestId("sample-coordinates")).toBeTruthy();
  });

  it("creates a circular geofence", () => {
    render(<App />);

    addCircle();

    const items = screen.getAllByTestId("geofence-item");
    expect(items).toHaveLength(1);
    expect(within(items[0]).getByText("Office Zone")).toBeTruthy();
    expect(within(items[0]).getByText(/Circle/)).toBeTruthy();
    expect(within(items[0]).getByTestId("geofence-state").textContent).toBe(
      "OUTSIDE",
    );
  });

  it("creates a polygon geofence with at least three vertices", () => {
    render(<App />);

    addPolygon();

    const items = screen.getAllByTestId("geofence-item");
    expect(items).toHaveLength(1);
    expect(within(items[0]).getByText("Campus Zone")).toBeTruthy();
    expect(within(items[0]).getByText(/Polygon/)).toBeTruthy();
    expect(within(items[0]).getByText(/4 vertices/)).toBeTruthy();
  });

  it("rejects a duplicate geofence name", () => {
    render(<App />);

    addCircle("Office Zone");

    fireEvent.change(screen.getByTestId("geofence-name"), {
      target: { value: "office zone" },
    });
    fireEvent.click(screen.getByTestId("add-geofence"));

    expect(screen.getAllByTestId("geofence-item")).toHaveLength(1);
    expect(screen.getByRole("alert").textContent).toMatch(/already exists/i);
  });

  it("rejects a circle with a non-positive radius", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("geofence-name"), {
      target: { value: "Invalid Circle" },
    });
    fireEvent.change(screen.getByTestId("circle-radius"), {
      target: { value: "0" },
    });
    fireEvent.click(screen.getByTestId("add-geofence"));

    expect(screen.queryAllByTestId("geofence-item")).toHaveLength(0);
    expect(screen.getByRole("alert").textContent).toMatch(/radius/i);
  });

  it("rejects a polygon with fewer than three vertices", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("geofence-name"), {
      target: { value: "Invalid Polygon" },
    });
    fireEvent.change(screen.getByTestId("geofence-shape"), {
      target: { value: "polygon" },
    });
    fireEvent.change(screen.getByTestId("polygon-coordinates"), {
      target: { value: "0,0\n0,1" },
    });
    fireEvent.click(screen.getByTestId("add-geofence"));

    expect(screen.queryAllByTestId("geofence-item")).toHaveLength(0);
    expect(screen.getByRole("alert").textContent).toMatch(/three vertices/i);
  });

  it("detects ENTER and EXIT events for a circular geofence", () => {
    render(<App />);

    addCircle();

    fireEvent.change(screen.getByTestId("sample-coordinates"), {
      target: {
        value: "0,0\n0,0.02",
      },
    });
    fireEvent.click(screen.getByTestId("evaluate-samples"));

    const log = screen.getByTestId("event-log");

    expect(within(log).getByText("ENTER")).toBeTruthy();
    expect(within(log).getByText("EXIT")).toBeTruthy();
    expect(within(log).getAllByText("Office Zone")).toHaveLength(2);
    expect(within(log).getByText(/Sample 1/)).toBeTruthy();
    expect(within(log).getByText(/Sample 2/)).toBeTruthy();

    const item = screen.getByTestId("geofence-item");
    expect(within(item).getByTestId("geofence-state").textContent).toBe(
      "OUTSIDE",
    );
  });

  it("detects transitions for a polygon geofence", () => {
    render(<App />);

    addPolygon();

    fireEvent.change(screen.getByTestId("sample-coordinates"), {
      target: {
        value: "1,1\n3,3",
      },
    });
    fireEvent.click(screen.getByTestId("evaluate-samples"));

    const log = screen.getByTestId("event-log");

    expect(within(log).getByText("ENTER")).toBeTruthy();
    expect(within(log).getByText("EXIT")).toBeTruthy();

    const item = screen.getByTestId("geofence-item");
    expect(within(item).getByTestId("geofence-state").textContent).toBe(
      "OUTSIDE",
    );
  });

  it("preserves geofence state between separate sample batches", () => {
    render(<App />);

    addCircle();

    fireEvent.change(screen.getByTestId("sample-coordinates"), {
      target: { value: "0,0" },
    });
    fireEvent.click(screen.getByTestId("evaluate-samples"));

    let item = screen.getByTestId("geofence-item");
    expect(within(item).getByTestId("geofence-state").textContent).toBe(
      "INSIDE",
    );
    expect(
      within(screen.getByTestId("event-log")).getAllByText("ENTER"),
    ).toHaveLength(1);

    fireEvent.change(screen.getByTestId("sample-coordinates"), {
      target: { value: "0,0.02" },
    });
    fireEvent.click(screen.getByTestId("evaluate-samples"));

    item = screen.getByTestId("geofence-item");
    expect(within(item).getByTestId("geofence-state").textContent).toBe(
      "OUTSIDE",
    );
    expect(
      within(screen.getByTestId("event-log")).getAllByText("EXIT"),
    ).toHaveLength(1);
  });

  it("does not emit duplicate events while the point remains inside", () => {
    render(<App />);

    addCircle();

    fireEvent.change(screen.getByTestId("sample-coordinates"), {
      target: { value: "0,0\n0.001,0.001" },
    });
    fireEvent.click(screen.getByTestId("evaluate-samples"));

    const log = screen.getByTestId("event-log");
    expect(within(log).getAllByText("ENTER")).toHaveLength(1);
    expect(within(log).queryByText("EXIT")).toBeNull();
  });

  it("does not partially update state when a sample batch is invalid", () => {
    render(<App />);

    addCircle();

    fireEvent.change(screen.getByTestId("sample-coordinates"), {
      target: { value: "0,0\ninvalid-coordinate" },
    });
    fireEvent.click(screen.getByTestId("evaluate-samples"));

    const item = screen.getByTestId("geofence-item");
    expect(within(item).getByTestId("geofence-state").textContent).toBe(
      "OUTSIDE",
    );
    expect(screen.getByTestId("event-log").textContent).toMatch(
      /No entry or exit events/i,
    );
    expect(screen.getByRole("alert").textContent).toMatch(/valid/i);
  });
});

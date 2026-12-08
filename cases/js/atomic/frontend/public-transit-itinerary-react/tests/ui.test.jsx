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

function getItineraryNames() {
  return screen.getAllByTestId("itinerary-card").map((card) => {
    return within(card)
      .getByTestId("itinerary-name")
      .textContent.replace(/^\d+\.\s*/, "");
  });
}

describe("Public Transit Itinerary Builder", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders the comparison interface and fixed departure time", () => {
    render(<App />);

    expect(screen.getByTestId("transit-comparator")).toBeInTheDocument();
    expect(screen.getByTestId("departure-time")).toHaveTextContent("08:00");
    expect(screen.getByTestId("comparison-priority")).toHaveValue("arrival");
    expect(screen.getAllByTestId("itinerary-card")).toHaveLength(4);
  });

  it("calculates arrival times from itinerary leg durations", () => {
    render(<App />);

    const cards = screen.getAllByTestId("itinerary-card");

    const arrivals = cards.map(
      (card) => within(card).getByTestId("arrival-time").textContent,
    );

    expect(arrivals).toEqual(["08:39", "08:46", "08:51", "08:54"]);
  });

  it("calculates transfers from changes between transit services", () => {
    render(<App />);

    const cards = screen.getAllByTestId("itinerary-card");

    const transfers = cards.map(
      (card) => within(card).getByTestId("transfer-count").textContent,
    );

    expect(transfers).toEqual(["1", "1", "1", "0"]);
  });

  it("calculates walking distance from walking legs", () => {
    render(<App />);

    const cards = screen.getAllByTestId("itinerary-card");

    const distances = cards.map(
      (card) => within(card).getByTestId("walking-distance").textContent,
    );

    expect(distances).toEqual(["0.30 km", "0.45 km", "0.15 km", "0.10 km"]);
  });

  it("ranks itineraries by earliest arrival by default", () => {
    render(<App />);

    expect(getItineraryNames()).toEqual([
      "Blue Express",
      "Metro Link",
      "Cross-town Local",
      "Direct Bus",
    ]);
  });

  it("ranks itineraries by fewest transfers", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("comparison-priority"), {
      target: { value: "transfers" },
    });

    expect(getItineraryNames()).toEqual([
      "Direct Bus",
      "Blue Express",
      "Metro Link",
      "Cross-town Local",
    ]);
  });

  it("ranks itineraries by least walking distance", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("comparison-priority"), {
      target: { value: "walking" },
    });

    expect(getItineraryNames()).toEqual([
      "Direct Bus",
      "Cross-town Local",
      "Blue Express",
      "Metro Link",
    ]);
  });

  it("updates the recommended itinerary when the priority changes", () => {
    render(<App />);

    expect(
      within(screen.getAllByTestId("itinerary-card")[0]).getByTestId(
        "recommended-itinerary",
      ),
    ).toHaveTextContent("Recommended");

    fireEvent.change(screen.getByTestId("comparison-priority"), {
      target: { value: "transfers" },
    });

    const firstCard = screen.getAllByTestId("itinerary-card")[0];

    expect(within(firstCard).getByTestId("itinerary-name")).toHaveTextContent(
      "Direct Bus",
    );

    expect(
      within(firstCard).getByTestId("recommended-itinerary"),
    ).toHaveTextContent("Recommended");

    expect(screen.getAllByTestId("recommended-itinerary")).toHaveLength(1);
  });

  it("keeps all itineraries visible after changing the comparison priority", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("comparison-priority"), {
      target: { value: "walking" },
    });

    expect(screen.getAllByTestId("itinerary-card")).toHaveLength(4);
  });

  it("displays the individual travel legs for every itinerary", () => {
    render(<App />);

    const cards = screen.getAllByTestId("itinerary-card");

    expect(within(cards[0]).getByTestId("itinerary-legs")).toHaveTextContent(
      "Bus · B12",
    );

    expect(within(cards[0]).getByTestId("itinerary-legs")).toHaveTextContent(
      "Walking",
    );

    expect(within(cards[0]).getByTestId("itinerary-legs")).toHaveTextContent(
      "Metro · M1",
    );
  });
});

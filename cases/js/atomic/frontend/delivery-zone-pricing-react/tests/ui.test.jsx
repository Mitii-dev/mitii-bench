import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "../src/App.jsx";

afterEach(() => {
  cleanup();
});

function getQuote() {
  return screen.getByRole("region", { name: "Delivery quote" });
}

function expectTotal(expected) {
  const totalLabel = within(getQuote()).getByText("Total delivery fee");
  expect(totalLabel.parentElement).toHaveTextContent(expected);
}

async function setCoordinates(user, x, y) {
  const xInput = screen.getByLabelText("East / west coordinate (km)");
  const yInput = screen.getByLabelText("North / south coordinate (km)");

  await user.clear(xInput);
  await user.type(xInput, String(x));

  await user.clear(yInput);
  await user.type(yInput, String(y));
}

describe("Delivery Zone Pricing Engine", () => {
  it("calculates the default Central zone delivery fee", () => {
    render(<App />);

    const quote = getQuote();

    expect(within(quote).getByRole("status")).toHaveTextContent(
      "Service available",
    );
    expect(within(quote).getByText("Central")).toBeInTheDocument();
    expect(
      within(quote).getByText("1.41 km from dispatch hub"),
    ).toBeInTheDocument();

    expectTotal("$25.00");
  });

  it("identifies the North zone using polygon coordinates", async () => {
    const user = userEvent.setup();
    render(<App />);

    await setCoordinates(user, 0, 5);

    const quote = getQuote();

    expect(within(quote).getByText("North")).toBeInTheDocument();
    expect(within(quote).getByText("Over 2–5 km")).toBeInTheDocument();
    expectTotal("$45.00");
  });

  it("identifies the South zone", async () => {
    const user = userEvent.setup();
    render(<App />);

    await setCoordinates(user, 0, -5);

    const quote = getQuote();

    expect(within(quote).getByText("South")).toBeInTheDocument();
    expectTotal("$43.00");
  });

  it("identifies the East zone", async () => {
    const user = userEvent.setup();
    render(<App />);

    await setCoordinates(user, 4, 0);

    const quote = getQuote();

    expect(within(quote).getByText("East")).toBeInTheDocument();
    expectTotal("$47.00");
  });

  it("identifies the West zone", async () => {
    const user = userEvent.setup();
    render(<App />);

    await setCoordinates(user, -4, 0);

    const quote = getQuote();

    expect(within(quote).getByText("West")).toBeInTheDocument();
    expectTotal("$45.00");
  });

  it("uses Central as the first matching zone on a shared boundary", async () => {
    const user = userEvent.setup();
    render(<App />);

    await setCoordinates(user, 3, 0);

    const quote = getQuote();

    expect(within(quote).getByText("Central")).toBeInTheDocument();
    expectTotal("$40.00");
  });

  it("applies the correct distance fee for the 5–8 km band", async () => {
    const user = userEvent.setup();
    render(<App />);

    await setCoordinates(user, 7, 0);

    const quote = getQuote();

    expect(within(quote).getByText("Over 5–8 km")).toBeInTheDocument();
    expectTotal("$62.00");
  });

  it("accepts a delivery exactly 10 km from the dispatch hub", async () => {
    const user = userEvent.setup();
    render(<App />);

    await setCoordinates(user, 10, 0);

    const quote = getQuote();

    expect(within(quote).getByRole("status")).toHaveTextContent(
      "Service available",
    );
    expect(within(quote).getByText("Over 8–10 km")).toBeInTheDocument();
    expectTotal("$82.00");
  });

  it("rejects a location beyond the maximum delivery distance", async () => {
    const user = userEvent.setup();
    render(<App />);

    await setCoordinates(user, 5, 9);

    const quote = getQuote();

    expect(within(quote).getByRole("status")).toHaveTextContent(
      "Delivery unavailable",
    );
    expect(
      within(quote).getByText(/exceeds the maximum delivery distance/i),
    ).toBeInTheDocument();
    expect(
      within(quote).queryByText("Total delivery fee"),
    ).not.toBeInTheDocument();
  });

  it("rejects locations outside every delivery polygon", async () => {
    const user = userEvent.setup();
    render(<App />);

    await setCoordinates(user, 12, 0);

    const quote = getQuote();

    expect(within(quote).getByRole("status")).toHaveTextContent(
      "Delivery unavailable",
    );
    expect(
      within(quote).getByText(/outside all delivery-zone polygons/i),
    ).toBeInTheDocument();
  });

  it("applies the $5 order-value discount at $500", async () => {
    const user = userEvent.setup();
    render(<App />);

    const orderInput = screen.getByLabelText("Order value ($)");
    await user.clear(orderInput);
    await user.type(orderInput, "500");

    const quote = getQuote();

    expect(
      within(quote).getByText("−$5.00", { selector: "dd" }),
    ).toBeInTheDocument();
    expectTotal("$20.00");
  });

  it("waives the zone base fee for orders of $1,000 or more", async () => {
    const user = userEvent.setup();
    render(<App />);

    const orderInput = screen.getByLabelText("Order value ($)");
    await user.clear(orderInput);
    await user.type(orderInput, "1000");

    const quote = getQuote();

    expect(
      within(quote).getByText("−$25.00", { selector: "dd" }),
    ).toBeInTheDocument();
    expectTotal("$0.00");
  });

  it("applies peak-hour and heavy-order surcharges independently", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(
      screen.getByRole("checkbox", { name: /Peak-hour surcharge/i }),
    );

    expectTotal("$37.00");

    await user.click(
      screen.getByRole("checkbox", { name: /Heavy-order surcharge/i }),
    );

    expectTotal("$57.00");

    await user.click(
      screen.getByRole("checkbox", { name: /Peak-hour surcharge/i }),
    );

    expectTotal("$45.00");
  });

  it("rejects a negative order value", async () => {
    const user = userEvent.setup();
    render(<App />);

    const orderInput = screen.getByLabelText("Order value ($)");

    await user.clear(orderInput);
    await user.type(orderInput, "-1");

    const quote = getQuote();

    expect(within(quote).getByRole("status")).toHaveTextContent(
      "Delivery unavailable",
    );
    expect(
      within(quote).getByText(/order value of \$0 or more/i),
    ).toBeInTheDocument();
  });

  it("shows validation feedback when a coordinate is empty", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.clear(screen.getByLabelText("East / west coordinate (km)"));

    const quote = getQuote();

    expect(within(quote).getByRole("status")).toHaveTextContent(
      "Delivery unavailable",
    );
    expect(
      within(quote).getByText(/enter valid coordinates/i),
    ).toBeInTheDocument();
  });
});

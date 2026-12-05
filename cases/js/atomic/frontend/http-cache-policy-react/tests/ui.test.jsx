import { describe, expect, it } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "../src/App.jsx";

describe("HTTP Cache Policy Simulator", () => {
  it("renders the simulator and calculates current age", () => {
    render(<App />);

    expect(
      screen.getByTestId("http-cache-policy-simulator"),
    ).toBeInTheDocument();
    expect(screen.getByTestId("current-age")).toHaveTextContent("30 seconds");
    expect(screen.getByTestId("freshness-status")).toHaveTextContent("Fresh");
  });

  it("marks a response stale when its age reaches max-age", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.clear(screen.getByTestId("elapsed-input"));
    await user.type(screen.getByTestId("elapsed-input"), "50");

    expect(screen.getByTestId("current-age")).toHaveTextContent("60 seconds");
    expect(screen.getByTestId("freshness-status")).toHaveTextContent("Stale");
  });

  it("requires validation for no-cache even while the response is fresh", async () => {
    const user = userEvent.setup();
    render(<App />);

    const policyInput = screen.getByTestId("cache-control-input");
    await user.clear(policyInput);
    await user.type(policyInput, "public, max-age=3600, no-cache");

    expect(screen.getByTestId("freshness-status")).toHaveTextContent(
      "Revalidation required",
    );
  });

  it("prevents revalidation when no-store is present", async () => {
    const user = userEvent.setup();
    render(<App />);

    const policyInput = screen.getByTestId("cache-control-input");
    await user.clear(policyInput);
    await user.type(policyInput, "no-store, max-age=60");

    expect(screen.getByTestId("freshness-status")).toHaveTextContent(
      "Not cacheable",
    );
    expect(screen.getByTestId("revalidate-cache")).toBeDisabled();
  });

  it("returns 304 when the cached and origin ETags match", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByTestId("revalidate-cache"));

    expect(screen.getByTestId("revalidation-result")).toHaveTextContent(
      "304 Not Modified",
    );
    expect(screen.getByTestId("revalidation-result")).toHaveTextContent(
      "ETag (If-None-Match)",
    );
  });

  it("uses ETag before Last-Modified when the ETags differ", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.clear(screen.getByTestId("origin-etag-input"));
    await user.type(screen.getByTestId("origin-etag-input"), '"v2"');

    await user.click(screen.getByTestId("revalidate-cache"));

    expect(screen.getByTestId("revalidation-result")).toHaveTextContent(
      "200 OK",
    );
    expect(screen.getByTestId("revalidation-result")).toHaveTextContent(
      "ETag (If-None-Match)",
    );
  });

  it("uses weak ETag comparison for GET-style validation", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.clear(screen.getByTestId("etag-input"));
    await user.type(screen.getByTestId("etag-input"), 'W/"v1"');

    await user.click(screen.getByTestId("revalidate-cache"));

    expect(screen.getByTestId("revalidation-result")).toHaveTextContent(
      "304 Not Modified",
    );
  });

  it("falls back to Last-Modified when no cached ETag exists", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.clear(screen.getByTestId("etag-input"));
    await user.clear(screen.getByTestId("origin-etag-input"));

    await user.click(screen.getByTestId("revalidate-cache"));

    expect(screen.getByTestId("revalidation-result")).toHaveTextContent(
      "304 Not Modified",
    );
    expect(screen.getByTestId("revalidation-result")).toHaveTextContent(
      "Last-Modified (If-Modified-Since)",
    );
  });

  it("returns 200 when the origin Last-Modified date is newer", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.clear(screen.getByTestId("etag-input"));
    await user.clear(screen.getByTestId("origin-etag-input"));

    await user.clear(screen.getByTestId("origin-last-modified-input"));
    await user.type(
      screen.getByTestId("origin-last-modified-input"),
      "Thu, 22 Oct 2015 07:28:00 GMT",
    );

    await user.click(screen.getByTestId("revalidate-cache"));

    expect(screen.getByTestId("revalidation-result")).toHaveTextContent(
      "200 OK",
    );
  });

  it("returns 200 when no usable validator exists", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.clear(screen.getByTestId("etag-input"));
    await user.clear(screen.getByTestId("origin-etag-input"));
    await user.clear(screen.getByTestId("last-modified-input"));
    await user.clear(screen.getByTestId("origin-last-modified-input"));

    await user.click(screen.getByTestId("revalidate-cache"));

    expect(screen.getByTestId("revalidation-result")).toHaveTextContent(
      "200 OK",
    );
    expect(screen.getByTestId("revalidation-result")).toHaveTextContent(
      "Validator: None",
    );
  });

  it("does not treat invalid age values as fresh", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.clear(screen.getByTestId("age-input"));
    await user.type(screen.getByTestId("age-input"), "-5");

    expect(screen.getByTestId("freshness-status")).toHaveTextContent(
      "Invalid age",
    );
  });
});

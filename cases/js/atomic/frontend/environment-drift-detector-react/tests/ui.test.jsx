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

function setConfigs(reference, comparison) {
  fireEvent.change(screen.getByTestId("reference-config"), {
    target: { value: reference },
  });

  fireEvent.change(screen.getByTestId("comparison-config"), {
    target: { value: comparison },
  });

  fireEvent.click(screen.getByTestId("compare-environments"));
}

describe("Environment Configuration Drift Detector", () => {
  it("identifies matching, different, missing, and extra keys", () => {
    render(<App />);

    setConfigs(
      "APP_NAME=Mitii\nLOG_LEVEL=info\nOLD_KEY=value",
      "APP_NAME=Mitii\nLOG_LEVEL=debug\nNEW_KEY=value",
    );

    expect(screen.getByTestId("total-keys").textContent).toBe("4");
    expect(screen.getByTestId("matching-count").textContent).toBe("1");
    expect(screen.getByTestId("different-count").textContent).toBe("1");
    expect(screen.getByTestId("missing-count").textContent).toBe("1");
    expect(screen.getByTestId("extra-count").textContent).toBe("1");

    const rows = screen.getAllByTestId("drift-row");
    const statuses = rows.map(
      (row) => within(row).getByTestId("drift-status").textContent,
    );

    expect(statuses).toEqual([
      "Matching",
      "Different",
      "Extra in comparison",
      "Missing in comparison",
    ]);
  });

  it("masks sensitive values while still detecting differences", () => {
    render(<App />);

    setConfigs(
      "DATABASE_PASSWORD=first-secret\nAPI_TOKEN=token-one",
      "DATABASE_PASSWORD=second-secret\nAPI_TOKEN=token-two",
    );

    expect(screen.getByTestId("different-count").textContent).toBe("2");

    const results = screen.getByTestId("drift-results");

    expect(results.textContent).not.toContain("first-secret");
    expect(results.textContent).not.toContain("second-secret");
    expect(results.textContent).not.toContain("token-one");
    expect(results.textContent).not.toContain("token-two");

    expect(screen.getAllByTestId("secret-value")).toHaveLength(4);
    expect(
      screen
        .getAllByTestId("secret-value")
        .every((element) => element.textContent === "••••••"),
    ).toBe(true);
  });

  it("masks a sensitive value when its key is missing from comparison", () => {
    render(<App />);

    setConfigs("PRIVATE_KEY=do-not-show-this", "");

    const results = screen.getByTestId("drift-results");

    expect(results.textContent).not.toContain("do-not-show-this");
    expect(screen.getByTestId("missing-count").textContent).toBe("1");
    expect(screen.getByTestId("secret-value").textContent).toBe("••••••");
  });

  it("supports export prefixes, quoted values, comments, and empty values", () => {
    render(<App />);

    setConfigs(
      '# reference\nexport APP_NAME="Mitii Bench"\nEMPTY=',
      "APP_NAME='Mitii Bench'\nEMPTY=",
    );

    expect(screen.getByTestId("matching-count").textContent).toBe("2");
    expect(screen.getByTestId("different-count").textContent).toBe("0");
  });

  it("reports malformed assignments with the input line number", () => {
    render(<App />);

    setConfigs("APP_NAME=Mitii\nINVALID_LINE", "APP_NAME=Mitii");

    expect(screen.getByTestId("comparison-error").textContent).toContain(
      "Reference configuration: invalid assignment on line 2.",
    );
    expect(screen.queryByTestId("drift-results")).toBeNull();
  });

  it("rejects invalid keys and duplicate keys", () => {
    render(<App />);

    setConfigs("APP-NAME=Mitii", "APP_NAME=Mitii");

    expect(screen.getByTestId("comparison-error").textContent).toContain(
      "invalid key on line 1",
    );

    setConfigs("APP_NAME=one\nAPP_NAME=two", "APP_NAME=one");

    expect(screen.getByTestId("comparison-error").textContent).toContain(
      'duplicate key "APP_NAME" on line 2',
    );
  });

  it("rejects unmatched quotes", () => {
    render(<App />);

    setConfigs('APP_NAME="Mitii', "APP_NAME=Mitii");

    expect(screen.getByTestId("comparison-error").textContent).toContain(
      "unmatched quote on line 1",
    );
  });

  it("does not retain stale results after an invalid comparison", () => {
    render(<App />);

    setConfigs("APP_NAME=Mitii", "APP_NAME=Mitii");

    expect(screen.getByTestId("drift-results")).toBeTruthy();

    fireEvent.change(screen.getByTestId("reference-config"), {
      target: { value: "INVALID_LINE" },
    });
    fireEvent.click(screen.getByTestId("compare-environments"));

    expect(screen.queryByTestId("drift-results")).toBeNull();
    expect(screen.getByTestId("comparison-error")).toBeTruthy();
  });

  it("handles empty configurations", () => {
    render(<App />);

    setConfigs("", "");

    expect(screen.getByTestId("total-keys").textContent).toBe("0");
    expect(
      screen.getByText("No configuration keys found in either environment."),
    ).toBeTruthy();
  });

  it("sorts result keys alphabetically", () => {
    render(<App />);

    setConfigs("ZEBRA=1\nALPHA=2\nMIDDLE=3", "ZEBRA=1\nALPHA=2\nMIDDLE=3");

    const keys = screen
      .getAllByTestId("drift-key")
      .map((element) => element.textContent);

    expect(keys).toEqual(["ALPHA", "MIDDLE", "ZEBRA"]);
  });
});

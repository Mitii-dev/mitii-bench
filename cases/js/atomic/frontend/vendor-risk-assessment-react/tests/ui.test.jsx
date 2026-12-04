import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { App, riskLevel, scoreVendor } from "../src/App.jsx";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("vendor risk scoring", () => {
  it("calculates a weighted score normalized to 100", () => {
    const criteria = [
      { id: "security", weight: 60 },
      { id: "finance", weight: 40 },
    ];

    expect(scoreVendor({ security: 5, finance: 3 }, criteria)).toBe(84);
  });

  it("classifies risk levels at the defined boundaries", () => {
    expect(riskLevel(80)).toBe("Low");
    expect(riskLevel(79)).toBe("Medium");
    expect(riskLevel(60)).toBe("Medium");
    expect(riskLevel(59)).toBe("High");
  });

  it("renders the vendor portfolio and selected vendor assessment", () => {
    render(<App />);

    expect(screen.getByTestId("vendor-risk-workspace")).toBeTruthy();
    expect(screen.getByTestId("vendor-list")).toBeTruthy();
    expect(screen.getByTestId("vendor-detail")).toBeTruthy();
    expect(
      within(screen.getByTestId("vendor-detail")).getByRole("heading", {
        name: "Northstar Cloud Services",
      }),
    ).toBeTruthy();
    expect(screen.getByTestId("risk-score").textContent).toContain("88");
  });

  it("switches vendor-specific assessment data", () => {
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: /Apex Data Systems/i }));

    expect(screen.getByTestId("vendor-detail").textContent).toContain(
      "Apex Data Systems",
    );
    expect(screen.getByTestId("risk-score").textContent).toContain("61");
    expect(screen.getByText("Penetration Test Summary")).toBeTruthy();
  });

  it("recalculates the score when a criterion score changes", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("criterion-score-security"), {
      target: { value: "1" },
    });

    expect(screen.getByTestId("risk-score").textContent).toContain("64");
  });

  it("blocks saving when criterion weights do not total 100", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("criterion-weight-security"), {
      target: { value: "20" },
    });
    fireEvent.click(screen.getByTestId("save-assessment"));

    expect(screen.getByRole("status").textContent).toMatch(
      /weights must total 100/i,
    );
  });

  it("blocks saving when a criterion is unscored", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("criterion-score-security"), {
      target: { value: "" },
    });
    fireEvent.click(screen.getByTestId("save-assessment"));

    expect(screen.getByRole("status").textContent).toMatch(
      /score every criterion/i,
    );
  });

  it("saves a valid assessment and updates the portfolio score", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("criterion-score-security"), {
      target: { value: "3" },
    });
    fireEvent.click(screen.getByTestId("save-assessment"));

    expect(screen.getByRole("status").textContent).toMatch(
      /saved successfully/i,
    );
    expect(screen.getByTestId("risk-score").textContent).toContain("76");

    const vendorList = within(screen.getByTestId("vendor-list"));
    expect(vendorList.getByText("76/100")).toBeTruthy();
  });

  it("adds evidence to the selected vendor", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("evidence-title"), {
      target: { value: "ISO 27001 Certificate" },
    });
    fireEvent.change(screen.getByTestId("evidence-type"), {
      target: { value: "Certificate" },
    });
    fireEvent.change(screen.getByTestId("evidence-status"), {
      target: { value: "Verified" },
    });
    fireEvent.click(screen.getByTestId("add-evidence"));

    expect(screen.getByText("ISO 27001 Certificate")).toBeTruthy();
    expect(screen.getByRole("status").textContent).toMatch(
      /evidence record added/i,
    );
  });

  it("rejects evidence with an empty title", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("add-evidence"));

    expect(screen.getByRole("status").textContent).toMatch(
      /complete all evidence fields/i,
    );
  });

  it("adds a mitigation action and allows its status to change", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("mitigation-title"), {
      target: { value: "Enable quarterly access review" },
    });
    fireEvent.change(screen.getByTestId("mitigation-owner"), {
      target: { value: "Security Team" },
    });
    fireEvent.change(screen.getByTestId("mitigation-due-date"), {
      target: { value: "2027-02-01" },
    });
    fireEvent.click(screen.getByTestId("add-mitigation"));

    expect(screen.getByText("Enable quarterly access review")).toBeTruthy();

    const statusSelect = screen.getByLabelText(
      "Enable quarterly access review status",
    );
    fireEvent.change(statusSelect, { target: { value: "Completed" } });

    expect(statusSelect.value).toBe("Completed");
  });

  it("rejects mitigation actions with missing fields", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("add-mitigation"));

    expect(screen.getByRole("status").textContent).toMatch(
      /mitigation title, owner, and due date/i,
    );
  });

  it("adds a review with the current assessment score", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("reviewer-name"), {
      target: { value: "Risk Committee" },
    });
    fireEvent.change(screen.getByTestId("review-notes"), {
      target: {
        value: "Reviewed controls and accepted the current residual risk.",
      },
    });
    fireEvent.click(screen.getByTestId("add-review"));

    const history = screen.getByTestId("review-history");
    expect(history.textContent).toContain("Risk Committee");
    expect(history.textContent).toContain(
      "Reviewed controls and accepted the current residual risk.",
    );
    expect(history.textContent).toContain("88/100");
  });

  it("rejects a review with empty notes", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("reviewer-name"), {
      target: { value: "Risk Committee" },
    });
    fireEvent.click(screen.getByTestId("add-review"));

    expect(screen.getByRole("status").textContent).toMatch(
      /reviewer name and review notes/i,
    );
  });

  it("adds a criterion and blocks saving until weights and scores are valid", () => {
    render(<App />);

    fireEvent.change(screen.getByLabelText("New criterion"), {
      target: { value: "Access Management" },
    });
    fireEvent.change(screen.getByLabelText("Weight (%)"), {
      target: { value: "10" },
    });
    fireEvent.click(screen.getByTestId("add-criterion"));

    expect(screen.getByText("Access Management")).toBeTruthy();

    fireEvent.change(screen.getByTestId("criterion-weight-security"), {
      target: { value: "20" },
    });
    fireEvent.click(screen.getByTestId("save-assessment"));

    expect(screen.getByRole("status").textContent).toMatch(
      /score every criterion/i,
    );
  });

  it("keeps evidence isolated between vendors", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("evidence-title"), {
      target: { value: "Northstar-only evidence" },
    });
    fireEvent.click(screen.getByTestId("add-evidence"));

    fireEvent.click(screen.getByRole("button", { name: /Apex Data Systems/i }));

    expect(screen.queryByText("Northstar-only evidence")).toBeNull();
    expect(screen.getByText("Penetration Test Summary")).toBeTruthy();
  });
});

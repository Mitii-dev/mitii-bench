import { afterEach, describe, expect, it } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { App } from "../src/App.jsx";

afterEach(cleanup);

function openClaim(claimId) {
  const claimReference = screen.getByText(claimId);
  const row = claimReference.closest("tr");

  fireEvent.click(within(row).getByRole("button", { name: "Review claim" }));
}

function setValue(label, value) {
  fireEvent.change(screen.getByLabelText(label), {
    target: { value },
  });
}

function acceptEvidence(name, notes = "Evidence reviewed and verified.") {
  const title = screen.getByText(name);
  const article = title.closest("article");

  fireEvent.change(
    within(article).getByLabelText(`Reviewer notes for ${name}`),
    { target: { value: notes } },
  );

  fireEvent.click(within(article).getByRole("button", { name: "Accepted" }));
}

function completeEvidenceReview() {
  acceptEvidence("Accident report");
  acceptEvidence("Vehicle damage photographs");
}

describe("Claims Adjudication Workbench", () => {
  it("renders the dashboard and seeded claims", () => {
    render(<App />);

    expect(
      screen.getByRole("heading", { name: "Claims Adjudication Workbench" }),
    ).toBeTruthy();

    expect(screen.getByText("CLM-2026-1042")).toBeTruthy();
    expect(screen.getByText("CLM-2026-1043")).toBeTruthy();
    expect(screen.getByText("CLM-2026-1044")).toBeTruthy();
    expect(screen.getByText("CLM-2026-1045")).toBeTruthy();
  });

  it("searches claims by claimant or reference", () => {
    render(<App />);

    setValue("Search claims", "Meera Nair");

    expect(screen.getByText("CLM-2026-1043")).toBeTruthy();
    expect(screen.queryByText("CLM-2026-1042")).toBeNull();
  });

  it("filters claims by status", () => {
    render(<App />);

    setValue("Filter by claim status", "Denied");

    expect(screen.getByText("CLM-2026-1045")).toBeTruthy();
    expect(screen.queryByText("CLM-2026-1042")).toBeNull();
  });

  it("opens a claim and displays its validation, evidence, and audit sections", () => {
    render(<App />);
    openClaim("CLM-2026-1042");

    expect(screen.getByText("Claim validation")).toBeTruthy();
    expect(screen.getByText("Evidence Review")).toBeTruthy();
    expect(screen.getByText("Adjudication Decision")).toBeTruthy();
    expect(screen.getByText("Audit history")).toBeTruthy();
    expect(screen.getByText("Accident report")).toBeTruthy();
  });

  it("passes validation for a valid claim", () => {
    render(<App />);
    openClaim("CLM-2026-1042");

    fireEvent.click(screen.getByRole("button", { name: "Run validation" }));

    expect(screen.getByRole("status").textContent).toMatch(
      /all claim validation checks passed/i,
    );
  });

  it("reports failed validation checks", () => {
    render(<App />);
    openClaim("CLM-2026-1043");

    fireEvent.click(screen.getByRole("button", { name: "Run validation" }));

    expect(screen.getByRole("alert").textContent).toMatch(/coverage/i);
  });

  it("requires reviewer notes before changing evidence status", () => {
    render(<App />);
    openClaim("CLM-2026-1042");

    const article = screen.getByText("Accident report").closest("article");

    fireEvent.click(within(article).getByRole("button", { name: "Accepted" }));

    expect(screen.getByRole("alert").textContent).toMatch(/reviewer notes/i);
    expect(within(article).getByText("Pending Review")).toBeTruthy();
  });

  it("updates evidence status after notes are provided", () => {
    render(<App />);
    openClaim("CLM-2026-1042");

    acceptEvidence("Accident report");

    const article = screen.getByText("Accident report").closest("article");

    expect(within(article).getAllByText("Accepted").length).toBeGreaterThan(0);
    expect(screen.getByText(/Accident report marked Accepted/i)).toBeTruthy();
  });

  it("prevents final adjudication when validation fails", () => {
    render(<App />);
    openClaim("CLM-2026-1043");

    setValue("Decision rationale", "Claim reviewed and approved.");

    fireEvent.click(
      screen.getByRole("button", {
        name: "Record adjudication decision",
      }),
    );

    expect(screen.getByRole("alert").textContent).toMatch(/validation/i);
    expect(screen.getAllByText("Pending Review").length).toBeGreaterThan(0);
  });

  it("prevents final adjudication while required evidence is incomplete", () => {
    render(<App />);
    openClaim("CLM-2026-1042");

    setValue("Decision rationale", "Claim reviewed and approved.");

    fireEvent.click(
      screen.getByRole("button", {
        name: "Record adjudication decision",
      }),
    );

    expect(screen.getByRole("alert").textContent).toMatch(/evidence/i);
    expect(screen.getAllByText("Pending Review").length).toBeGreaterThan(0);
  });

  it("requires a decision rationale", () => {
    render(<App />);
    openClaim("CLM-2026-1042");
    completeEvidenceReview();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Record adjudication decision",
      }),
    );

    expect(screen.getByRole("alert").textContent).toMatch(/rationale/i);
  });

  it("records an approved decision after validation and evidence review", () => {
    render(<App />);
    openClaim("CLM-2026-1042");
    completeEvidenceReview();

    setValue("Decision outcome", "Approved");
    setValue(
      "Decision rationale",
      "Incident verified and covered by the active policy.",
    );

    fireEvent.click(
      screen.getByRole("button", {
        name: "Record adjudication decision",
      }),
    );

    expect(
      screen.getByText("Incident verified and covered by the active policy."),
    ).toBeTruthy();
    expect(screen.getByRole("status").textContent).toMatch(/approved/i);
  });

  it("allows More Information Required when validation is incomplete", () => {
    render(<App />);
    openClaim("CLM-2026-1043");

    setValue("Decision outcome", "More Information Required");
    setValue(
      "Decision rationale",
      "Updated coverage documentation is required.",
    );

    fireEvent.click(
      screen.getByRole("button", {
        name: "Record adjudication decision",
      }),
    );

    expect(
      screen.getByText("Updated coverage documentation is required."),
    ).toBeTruthy();
    expect(screen.getByRole("status").textContent).toMatch(
      /more information required/i,
    );
  });

  it("moves a submitted appeal into Under Review", () => {
    render(<App />);
    openClaim("CLM-2026-1045");

    fireEvent.click(screen.getByRole("button", { name: "Mark Under Review" }));

    expect(screen.getByText("Under Review")).toBeTruthy();
    expect(screen.getByRole("status").textContent).toMatch(
      /Appeal moved to Under Review/i,
    );
  });

  it("overturns an appeal and approves the original claim", () => {
    render(<App />);
    openClaim("CLM-2026-1045");

    fireEvent.click(screen.getByRole("button", { name: "Mark Under Review" }));

    setValue("Appeal reviewer notes", "New evidence supports the claim.");
    setValue(
      "Appeal resolution rationale",
      "The additional repair evidence supports coverage.",
    );

    fireEvent.click(screen.getByRole("button", { name: "Overturn appeal" }));

    expect(screen.getAllByText("Approved").length).toBeGreaterThan(0);
    expect(
      screen.getByText("The additional repair evidence supports coverage."),
    ).toBeTruthy();
    expect(screen.getByText("Overturned")).toBeTruthy();
  });

  it("upholds an appeal and retains the denied claim status", () => {
    render(<App />);
    openClaim("CLM-2026-1045");

    fireEvent.click(screen.getByRole("button", { name: "Mark Under Review" }));

    setValue("Appeal reviewer notes", "Original decision reviewed.");
    setValue(
      "Appeal resolution rationale",
      "The original denial remains supported by the evidence.",
    );

    fireEvent.click(screen.getByRole("button", { name: "Uphold appeal" }));

    expect(screen.getAllByText("Denied").length).toBeGreaterThan(0);
    expect(screen.getByText("Upheld")).toBeTruthy();
  });

  it("displays audit entries after workflow actions", () => {
    render(<App />);
    openClaim("CLM-2026-1042");

    fireEvent.click(screen.getByRole("button", { name: "Run validation" }));

    const auditSection = screen
      .getByRole("heading", { name: "Audit history" })
      .closest("section");

    expect(within(auditSection).getByText("Validation")).toBeTruthy();
    expect(
      within(auditSection).getByText(/all claim validation checks passed/i),
    ).toBeTruthy();
  });

  it("returns to the claims dashboard", () => {
    render(<App />);
    openClaim("CLM-2026-1042");

    fireEvent.click(screen.getByRole("button", { name: "← Claims dashboard" }));

    expect(screen.getByText("Claims queue")).toBeTruthy();
  });

  it("restores the initial demo data when reset is selected", () => {
    render(<App />);
    openClaim("CLM-2026-1042");

    fireEvent.click(screen.getByRole("button", { name: "Reset demo data" }));

    expect(screen.getByText("Claims queue")).toBeTruthy();
    expect(screen.getByText("CLM-2026-1042")).toBeTruthy();
    expect(screen.getByText("CLM-2026-1045")).toBeTruthy();
    expect(screen.getByRole("status").textContent).toMatch(/restored/i);
  });
});

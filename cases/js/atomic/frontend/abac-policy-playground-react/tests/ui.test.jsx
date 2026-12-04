import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App, evaluatePolicy } from "../src/App.jsx";

afterEach(() => {
  cleanup();
});

const baseRequest = {
  subject: {
    userId: "user-1",
    role: "employee",
    department: "engineering",
    clearance: "confidential",
  },
  resource: {
    resourceId: "doc-1",
    ownerId: "user-2",
    department: "engineering",
    classification: "internal",
  },
  action: "read",
  environment: {
    network: "corporate",
    mfaVerified: true,
    accessTime: "business-hours",
  },
};

describe("evaluatePolicy", () => {
  it("allows a same-department read with sufficient clearance", () => {
    const result = evaluatePolicy(baseRequest);

    expect(result.decision).toBe("allow");
    expect(result.matchedRule).toBe("ALLOW-SAME-DEPARTMENT");
  });

  it("denies access when classification exceeds subject clearance", () => {
    const result = evaluatePolicy({
      ...baseRequest,
      resource: {
        ...baseRequest.resource,
        classification: "restricted",
      },
    });

    expect(result.decision).toBe("deny");
    expect(result.matchedRule).toBe("DENY-CLASSIFICATION");
  });

  it("applies explicit deny rules before administrator access", () => {
    const result = evaluatePolicy({
      ...baseRequest,
      subject: {
        ...baseRequest.subject,
        role: "admin",
      },
      action: "update",
      environment: {
        ...baseRequest.environment,
        mfaVerified: false,
      },
    });

    expect(result.decision).toBe("deny");
    expect(result.matchedRule).toBe("DENY-MFA");
  });

  it("denies write actions from a non-corporate network", () => {
    const result = evaluatePolicy({
      ...baseRequest,
      action: "delete",
      environment: {
        ...baseRequest.environment,
        network: "public",
      },
    });

    expect(result.decision).toBe("deny");
    expect(result.matchedRule).toBe("DENY-NETWORK");
  });

  it("denies write actions outside business hours", () => {
    const result = evaluatePolicy({
      ...baseRequest,
      action: "update",
      environment: {
        ...baseRequest.environment,
        accessTime: "after-hours",
      },
    });

    expect(result.decision).toBe("deny");
    expect(result.matchedRule).toBe("DENY-ACCESS-TIME");
  });

  it("allows administrators when no explicit deny applies", () => {
    const result = evaluatePolicy({
      ...baseRequest,
      subject: {
        ...baseRequest.subject,
        role: "admin",
      },
      action: "delete",
    });

    expect(result.decision).toBe("allow");
    expect(result.matchedRule).toBe("ALLOW-ADMIN");
  });

  it("allows owners to update their own resources", () => {
    const result = evaluatePolicy({
      ...baseRequest,
      resource: {
        ...baseRequest.resource,
        ownerId: baseRequest.subject.userId,
      },
      action: "update",
    });

    expect(result.decision).toBe("allow");
    expect(result.matchedRule).toBe("ALLOW-OWNER");
  });

  it("denies unmatched requests by default", () => {
    const result = evaluatePolicy({
      ...baseRequest,
      subject: {
        ...baseRequest.subject,
        department: "finance",
      },
      resource: {
        ...baseRequest.resource,
        department: "engineering",
      },
    });

    expect(result.decision).toBe("deny");
    expect(result.matchedRule).toBe("DENY-DEFAULT");
  });

  it("returns a human-readable explanation", () => {
    const result = evaluatePolicy(baseRequest);

    expect(result.explanation).toEqual(expect.any(String));
    expect(result.explanation.length).toBeGreaterThan(10);
  });
});

describe("ABAC Policy Playground UI", () => {
  it("renders the attribute groups and action controls", () => {
    render(<App />);

    expect(screen.getByTestId("abac-playground")).toBeInTheDocument();
    expect(screen.getByLabelText("User ID")).toBeInTheDocument();
    expect(screen.getByLabelText("Resource ID")).toBeInTheDocument();
    expect(screen.getByLabelText("Requested action")).toBeInTheDocument();
    expect(screen.getByLabelText("Network")).toBeInTheDocument();
    expect(screen.getByLabelText("MFA verified")).toBeInTheDocument();
  });

  it("evaluates the current attributes and displays the decision", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByTestId("evaluate-button"));

    expect(screen.getByTestId("evaluation-result")).toHaveTextContent("ALLOW");
    expect(screen.getByTestId("matched-rule")).toHaveTextContent("ALLOW-OWNER");
    expect(screen.getByTestId("decision-explanation")).toBeInTheDocument();
  });

  it("updates the decision when attributes change", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.selectOptions(
      screen.getByLabelText("Requested action"),
      "update",
    );
    await user.click(screen.getByLabelText("MFA verified"));
    await user.click(screen.getByTestId("evaluate-button"));

    expect(screen.getByTestId("evaluation-result")).toHaveTextContent("DENY");
    expect(screen.getByTestId("matched-rule")).toHaveTextContent("DENY-MFA");
  });

  it("resets attributes and clears the previous result", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByTestId("evaluate-button"));
    expect(screen.getByTestId("matched-rule")).toBeInTheDocument();

    await user.click(screen.getByTestId("reset-button"));

    expect(screen.getByLabelText("User ID")).toHaveValue("user-101");
    expect(screen.getByLabelText("Requested action")).toHaveValue("read");
    expect(screen.queryByTestId("matched-rule")).not.toBeInTheDocument();
  });
});

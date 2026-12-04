import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App, inspectJwt } from "../src/App.jsx";

afterEach(() => {
  cleanup();
});

const NOW = Date.UTC(2026, 11, 4, 12, 0, 0);

function encodeSegment(value) {
  return Buffer.from(JSON.stringify(value), "utf8").toString("base64url");
}

function createToken(
  header = { alg: "HS256", typ: "JWT" },
  payload = { sub: "user-123" },
  signature = "sample-signature",
) {
  return `${encodeSegment(header)}.${encodeSegment(payload)}.${signature}`;
}

describe("inspectJwt", () => {
  it("decodes the header, payload, and signature", () => {
    const token = createToken(
      { alg: "HS256", typ: "JWT" },
      { sub: "user-123", role: "admin" },
    );

    const result = inspectJwt(token, NOW);

    expect(result.valid).toBe(true);
    expect(result.header).toEqual({ alg: "HS256", typ: "JWT" });
    expect(result.payload).toEqual({
      sub: "user-123",
      role: "admin",
    });
    expect(result.signature).toBe("sample-signature");
    expect(result.errors).toEqual([]);
  });

  it("rejects an empty token", () => {
    const result = inspectJwt("", NOW);

    expect(result.valid).toBe(false);
    expect(result.errors).toContain("Enter a JWT to inspect.");
  });

  it("rejects tokens that do not contain exactly three segments", () => {
    expect(inspectJwt("one.two", NOW).valid).toBe(false);
    expect(inspectJwt("one.two.three.four", NOW).valid).toBe(false);
  });

  it("rejects an empty header or payload segment", () => {
    const emptyHeader = inspectJwt(
      `.${encodeSegment({ sub: "user" })}.signature`,
      NOW,
    );

    const emptyPayload = inspectJwt(
      `${encodeSegment({ alg: "HS256" })}..signature`,
      NOW,
    );

    expect(emptyHeader.valid).toBe(false);
    expect(emptyHeader.errors).toContain("The JWT header segment is empty.");

    expect(emptyPayload.valid).toBe(false);
    expect(emptyPayload.errors).toContain("The JWT payload segment is empty.");
  });

  it("rejects invalid Base64URL data", () => {
    const result = inspectJwt(
      `%%%${encodeSegment({})}.${encodeSegment({})}.sig`,
      NOW,
    );

    expect(result.valid).toBe(false);
    expect(result.errors.length).toBeGreaterThan(0);
  });

  it("rejects invalid JSON in the header", () => {
    const invalidHeader = Buffer.from("not-json").toString("base64url");
    const result = inspectJwt(
      `${invalidHeader}.${encodeSegment({ sub: "user" })}.signature`,
      NOW,
    );

    expect(result.valid).toBe(false);
    expect(result.errors).toContain(
      "The JWT header segment contains invalid JSON.",
    );
  });

  it("rejects invalid JSON in the payload", () => {
    const invalidPayload = Buffer.from("not-json").toString("base64url");
    const result = inspectJwt(
      `${encodeSegment({ alg: "HS256" })}.${invalidPayload}.signature`,
      NOW,
    );

    expect(result.valid).toBe(false);
    expect(result.errors).toContain(
      "The JWT payload segment contains invalid JSON.",
    );
  });

  it("rejects arrays and primitive values as header or payload", () => {
    const arrayHeader = Buffer.from("[]").toString("base64url");
    const result = inspectJwt(
      `${arrayHeader}.${encodeSegment({ sub: "user" })}.signature`,
      NOW,
    );

    expect(result.valid).toBe(false);
    expect(result.errors).toContain("The JWT header must be a JSON object.");
  });

  it("detects expired tokens", () => {
    const result = inspectJwt(createToken({}, { exp: NOW / 1000 - 60 }), NOW);

    expect(result.valid).toBe(true);
    expect(result.claims.exp.status).toBe("expired");
    expect(
      result.warnings.some((warning) => warning.includes("Token expired")),
    ).toBe(true);
  });

  it("detects tokens that are not yet valid", () => {
    const result = inspectJwt(createToken({}, { nbf: NOW / 1000 + 300 }), NOW);

    expect(result.claims.nbf.status).toBe("not-yet-valid");
    expect(
      result.warnings.some((warning) => warning.includes("not valid until")),
    ).toBe(true);
  });

  it("recognizes active expiry and not-before claims", () => {
    const result = inspectJwt(
      createToken(
        {},
        {
          exp: NOW / 1000 + 3600,
          nbf: NOW / 1000 - 60,
        },
      ),
      NOW,
    );

    expect(result.claims.exp.status).toBe("active");
    expect(result.claims.nbf.status).toBe("active");
  });

  it("inspects the issued-at claim", () => {
    const issuedAt = NOW / 1000 - 3600;
    const result = inspectJwt(createToken({}, { iat: issuedAt }), NOW);

    expect(result.claims.iat.status).toBe("available");
    expect(result.claims.iat.value).toBe(issuedAt);
  });

  it("reports non-numeric time claims without crashing", () => {
    const result = inspectJwt(
      createToken({}, { exp: "tomorrow", nbf: null, iat: "yesterday" }),
      NOW,
    );

    expect(result.valid).toBe(true);
    expect(result.claims.exp.status).toBe("invalid");
    expect(result.claims.nbf.status).toBe("invalid");
    expect(result.claims.iat.status).toBe("invalid");
  });

  it("reports missing time claims", () => {
    const result = inspectJwt(createToken({}, { sub: "user-123" }), NOW);

    expect(result.claims.exp.status).toBe("missing");
    expect(result.claims.nbf.status).toBe("missing");
    expect(result.claims.iat.status).toBe("missing");
  });

  it("warns when the signature is empty", () => {
    const result = inspectJwt(createToken({}, { sub: "user-123" }, ""), NOW);

    expect(result.valid).toBe(true);
    expect(result.signature).toBe("");
    expect(
      result.warnings.some((warning) => warning.includes("empty signature")),
    ).toBe(true);
  });

  it('warns when the algorithm is "none"', () => {
    const result = inspectJwt(
      createToken({ alg: "none" }, { sub: "user-123" }, ""),
      NOW,
    );

    expect(result.warnings.some((warning) => warning.includes('"none"'))).toBe(
      true,
    );
  });

  it("does not mutate the supplied token", () => {
    const token = createToken();
    const original = token;

    inspectJwt(token, NOW);

    expect(token).toBe(original);
  });
});

describe("JWT Inspection Workbench", () => {
  it("renders the token input and inspection action", () => {
    render(<App />);

    expect(screen.getByTestId("jwt-inspection-workbench")).toBeInTheDocument();
    expect(screen.getByTestId("jwt-input")).toBeInTheDocument();
    expect(screen.getByTestId("inspect-button")).toBeInTheDocument();
    expect(screen.getByTestId("clear-button")).toBeInTheDocument();
  });

  it("decodes and displays a valid token", async () => {
    const user = userEvent.setup();
    render(<App />);

    const token = createToken(
      { alg: "HS256", typ: "JWT" },
      { sub: "user-123", role: "admin" },
    );

    await user.type(screen.getByTestId("jwt-input"), token);
    await user.click(screen.getByTestId("inspect-button"));

    expect(screen.getByTestId("jwt-inspection-result")).toBeInTheDocument();
    expect(screen.getByTestId("token-status")).toHaveTextContent(
      "Structure decoded",
    );
    expect(screen.getByTestId("header-section")).toHaveTextContent("HS256");
    expect(screen.getByTestId("payload-section")).toHaveTextContent("user-123");
    expect(screen.getByTestId("signature-section")).toHaveTextContent(
      "sample-signature",
    );
  });

  it("displays an error for an invalid token", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByTestId("jwt-input"), "invalid-token");
    await user.click(screen.getByTestId("inspect-button"));

    expect(screen.getByTestId("token-status")).toHaveTextContent(
      "Inspection failed",
    );
    expect(screen.getByTestId("inspection-errors")).toBeInTheDocument();
  });

  it("displays expiry information for a token with an exp claim", async () => {
    const user = userEvent.setup();
    render(<App />);

    const token = createToken(
      {},
      { exp: Math.floor(Date.now() / 1000) + 3600 },
    );

    await user.type(screen.getByTestId("jwt-input"), token);
    await user.click(screen.getByTestId("inspect-button"));

    expect(screen.getByTestId("claim-exp")).toHaveTextContent(
      "Token expires on",
    );
  });

  it("clears the token and inspection result", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByTestId("jwt-input"), createToken());
    await user.click(screen.getByTestId("inspect-button"));

    expect(screen.getByTestId("jwt-inspection-result")).toBeInTheDocument();

    await user.click(screen.getByTestId("clear-button"));

    expect(screen.getByTestId("jwt-input")).toHaveValue("");
    expect(
      screen.queryByTestId("jwt-inspection-result"),
    ).not.toBeInTheDocument();
  });

  it("clears stale inspection results when the token changes", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByTestId("jwt-input"), createToken());
    await user.click(screen.getByTestId("inspect-button"));

    expect(screen.getByTestId("jwt-inspection-result")).toBeInTheDocument();

    await user.type(screen.getByTestId("jwt-input"), "x");

    expect(
      screen.queryByTestId("jwt-inspection-result"),
    ).not.toBeInTheDocument();
  });
});

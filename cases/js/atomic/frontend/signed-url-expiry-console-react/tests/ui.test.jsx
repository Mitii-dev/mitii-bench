import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import {
  App,
  generateMockLinks,
  inspectLinkExpiry,
  validateLinkAccess,
} from "../src/App.jsx";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const baseTime = Date.parse("2026-01-01T12:00:00.000Z");

function makeLink(overrides = {}) {
  return {
    id: "test-link",
    url: "https://example.test/resource?token=mock",
    resource: "report.pdf",
    createdAt: new Date(baseTime - 3600000).toISOString(),
    notBefore: new Date(baseTime - 1000).toISOString(),
    expiresAt: new Date(baseTime + 3600000).toISOString(),
    revoked: false,
    ...overrides,
  };
}

describe("generateMockLinks", () => {
  it("generates the requested number of deterministic records", () => {
    const first = generateMockLinks(4, baseTime);
    const second = generateMockLinks(4, baseTime);

    expect(first).toEqual(second);
    expect(first).toHaveLength(4);
    expect(first[0]).toMatchObject({
      id: "link-001",
      resource: "document-01.pdf",
      revoked: false,
    });
    expect(first[0].url).toContain("mock-1");
  });

  it("creates records with valid ISO access-window timestamps", () => {
    const links = generateMockLinks(8, baseTime);

    links.forEach((link) => {
      expect(Number.isNaN(Date.parse(link.createdAt))).toBe(false);
      expect(Number.isNaN(Date.parse(link.notBefore))).toBe(false);
      expect(Number.isNaN(Date.parse(link.expiresAt))).toBe(false);
      expect(Date.parse(link.expiresAt)).toBeGreaterThan(
        Date.parse(link.notBefore),
      );
    });
  });

  it("includes varied lifecycle windows", () => {
    const links = generateMockLinks(4, baseTime);

    const statuses = links.map(
      (link) => inspectLinkExpiry(link, baseTime).status,
    );

    expect(statuses).toEqual(["EXPIRED", "NOT_YET_VALID", "ACTIVE", "ACTIVE"]);
  });

  it("rejects invalid generation counts", () => {
    expect(() => generateMockLinks(0, baseTime)).toThrow();
    expect(() => generateMockLinks(51, baseTime)).toThrow();
    expect(() => generateMockLinks(1.5, baseTime)).toThrow();
  });

  it("rejects an invalid generation timestamp", () => {
    expect(() => generateMockLinks(2, Number.NaN)).toThrow();
  });
});

describe("inspectLinkExpiry", () => {
  it("classifies a link before its activation time", () => {
    const link = makeLink({
      notBefore: new Date(baseTime + 1000).toISOString(),
    });

    expect(inspectLinkExpiry(link, baseTime)).toMatchObject({
      status: "NOT_YET_VALID",
      isExpired: false,
      isRevoked: false,
      remainingMs: 3600000,
    });
  });

  it("classifies a link as active at its inclusive start boundary", () => {
    const link = makeLink({
      notBefore: new Date(baseTime).toISOString(),
    });

    expect(inspectLinkExpiry(link, baseTime).status).toBe("ACTIVE");
  });

  it("classifies a link as expired at its exclusive expiry boundary", () => {
    const link = makeLink({
      expiresAt: new Date(baseTime).toISOString(),
    });

    expect(inspectLinkExpiry(link, baseTime)).toMatchObject({
      status: "EXPIRED",
      isExpired: true,
      remainingMs: 0,
    });
  });

  it("gives revoked status precedence over other lifecycle states", () => {
    const link = makeLink({
      revoked: true,
      notBefore: new Date(baseTime - 3600000).toISOString(),
      expiresAt: new Date(baseTime - 1000).toISOString(),
    });

    expect(inspectLinkExpiry(link, baseTime)).toMatchObject({
      status: "REVOKED",
      isRevoked: true,
      isExpired: true,
      remainingMs: 0,
    });
  });

  it("returns the correct remaining time for an active link", () => {
    const link = makeLink({
      expiresAt: new Date(baseTime + 90000).toISOString(),
    });

    expect(inspectLinkExpiry(link, baseTime).remainingMs).toBe(90000);
  });

  it("rejects invalid or reversed access windows", () => {
    expect(() =>
      inspectLinkExpiry(makeLink({ notBefore: "invalid" }), baseTime),
    ).toThrow();

    expect(() =>
      inspectLinkExpiry(
        makeLink({
          notBefore: new Date(baseTime + 5000).toISOString(),
          expiresAt: new Date(baseTime + 1000).toISOString(),
        }),
        baseTime,
      ),
    ).toThrow();
  });
});

describe("validateLinkAccess", () => {
  it("allows access within the valid window", () => {
    const result = validateLinkAccess(makeLink(), baseTime);

    expect(result).toMatchObject({
      allowed: true,
      status: "ACTIVE",
    });
    expect(result.reason).toMatch(/allowed/i);
  });

  it("denies access before the activation time", () => {
    const link = makeLink({
      notBefore: new Date(baseTime + 1000).toISOString(),
    });

    expect(validateLinkAccess(link, baseTime)).toMatchObject({
      allowed: false,
      status: "NOT_YET_VALID",
    });
  });

  it("denies access at and after expiry", () => {
    const link = makeLink({
      expiresAt: new Date(baseTime).toISOString(),
    });

    expect(validateLinkAccess(link, baseTime)).toMatchObject({
      allowed: false,
      status: "EXPIRED",
    });
  });

  it("denies access to revoked links even inside the valid window", () => {
    expect(
      validateLinkAccess(makeLink({ revoked: true }), baseTime),
    ).toMatchObject({
      allowed: false,
      status: "REVOKED",
    });
  });

  it("does not mutate the supplied link", () => {
    const link = makeLink();
    const original = { ...link };

    validateLinkAccess(link, baseTime);

    expect(link).toEqual(original);
  });
});

describe("Signed URL Lifecycle Console UI", () => {
  it("renders the dashboard and lifecycle summary", () => {
    render(<App />);

    expect(screen.getByTestId("signed-url-lifecycle-console")).toBeTruthy();
    expect(screen.getByTestId("lifecycle-summary")).toBeTruthy();
    expect(screen.getByTestId("signed-url-list")).toBeTruthy();
    expect(screen.getByTestId("total-links").textContent).toBe("8");
    expect(screen.getByTestId("active-links").textContent).toBe("4");
    expect(screen.getByTestId("not-yet-valid-links").textContent).toBe("2");
    expect(screen.getByTestId("expired-links").textContent).toBe("2");
  });

  it("generates the requested number of links", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("link-count"), {
      target: { value: "3" },
    });
    fireEvent.click(screen.getByTestId("generate-links"));

    expect(screen.getByTestId("total-links").textContent).toBe("3");
    expect(screen.getByTestId("signed-url-row-link-001")).toBeTruthy();
    expect(screen.getByTestId("signed-url-row-link-003")).toBeTruthy();
    expect(screen.queryByTestId("signed-url-row-link-004")).toBeNull();
  });

  it("shows an error for an invalid generation count", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("link-count"), {
      target: { value: "0" },
    });
    fireEvent.click(screen.getByTestId("generate-links"));

    expect(screen.getByRole("alert").textContent).toMatch(/count/i);
  });

  it("validates an active link and displays the access result", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("validate-link-link-003"));

    const result = screen.getByTestId("access-validation-result");
    expect(result.textContent).toContain("link-003");
    expect(result.textContent).toMatch(/access allowed/i);
    expect(result.textContent).toContain("ALLOWED");
  });

  it("revokes a link and updates its lifecycle status", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("revoke-link-link-003"));

    expect(screen.getByTestId("link-status-link-003").textContent).toBe(
      "Revoked",
    );
    expect(screen.getByTestId("revoked-links").textContent).toBe("1");
    expect(screen.getByTestId("revoke-link-link-003").disabled).toBe(true);
  });

  it("denies access after a link is revoked", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("revoke-link-link-003"));
    fireEvent.click(screen.getByTestId("validate-link-link-003"));

    const result = screen.getByTestId("access-validation-result");
    expect(result.textContent).toMatch(/revoked/i);
    expect(result.textContent).toContain("DENIED");
  });

  it("keeps a revoked link revoked when the inspection time changes", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("revoke-link-link-003"));

    fireEvent.change(screen.getByTestId("current-time"), {
      target: { value: "2026-01-01T13:00" },
    });

    expect(screen.getByTestId("link-status-link-003").textContent).toBe(
      "Revoked",
    );
  });

  it("does not change unrelated records when one link is revoked", () => {
    render(<App />);

    const before = screen.getByTestId("link-status-link-004").textContent;

    fireEvent.click(screen.getByTestId("revoke-link-link-003"));

    expect(screen.getByTestId("link-status-link-004").textContent).toBe(before);
  });
});

import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App, detectSecrets, redactText } from "../src/App.jsx";

afterEach(() => {
  cleanup();
});

describe("detectSecrets", () => {
  it("detects API keys and access tokens", () => {
    const text = "Request failed: api_key=sk_live_1234567890123456";

    const matches = detectSecrets(text);

    expect(matches).toHaveLength(1);
    expect(matches[0].type).toBe("API_KEY");
    expect(matches[0].value).toBe("sk_live_1234567890123456");
  });

  it("detects JWT tokens", () => {
    const token = "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTYifQ.signature123";
    const matches = detectSecrets(`Authorization: ${token}`);

    expect(matches).toHaveLength(1);
    expect(matches[0].type).toBe("JWT");
    expect(matches[0].value).toBe(token);
  });

  it("detects password assignments without matching the field name", () => {
    const text = 'user=admin password="hunter2" status=failed';
    const matches = detectSecrets(text);

    expect(matches).toHaveLength(1);
    expect(matches[0].type).toBe("PASSWORD");
    expect(matches[0].value).toBe("hunter2");
    expect(text.slice(matches[0].start, matches[0].end)).toBe("hunter2");
  });

  it("detects valid credit card numbers", () => {
    const matches = detectSecrets("Payment card: 4111 1111 1111 1111");

    expect(matches).toHaveLength(1);
    expect(matches[0].type).toBe("CREDIT_CARD");
  });

  it("does not redact invalid credit card numbers", () => {
    const matches = detectSecrets("Reference number: 4111 1111 1111 1112");

    expect(matches).toHaveLength(0);
  });

  it("detects PEM private key blocks", () => {
    const privateKey = [
      "-----BEGIN PRIVATE KEY-----",
      "sample-private-key-content",
      "-----END PRIVATE KEY-----",
    ].join("\n");

    const matches = detectSecrets(`Configuration:\n${privateKey}`);

    expect(matches).toHaveLength(1);
    expect(matches[0].type).toBe("PRIVATE_KEY");
    expect(matches[0].value).toBe(privateKey);
  });

  it("detects custom secrets", () => {
    const matches = detectSecrets("User token: INTERNAL-SECRET-42", {}, [
      "INTERNAL-SECRET-42",
    ]);

    expect(matches).toHaveLength(1);
    expect(matches[0].type).toBe("CUSTOM_SECRET");
  });

  it("detects every occurrence of a custom secret", () => {
    const matches = detectSecrets("first=PRIVATE-123 second=PRIVATE-123", {}, [
      "PRIVATE-123",
    ]);

    expect(matches).toHaveLength(2);
  });

  it("respects disabled detection rules", () => {
    const matches = detectSecrets("api_key=sk_live_1234567890123456", {
      apiKey: false,
    });

    expect(matches).toHaveLength(0);
  });

  it("preserves match positions", () => {
    const text = "prefix api_key=sk_live_1234567890123456 suffix";
    const matches = detectSecrets(text);
    const match = matches[0];

    expect(text.slice(match.start, match.end)).toBe(match.value);
    expect(match.start).toBe(text.indexOf(match.value));
  });

  it("does not return overlapping matches more than once", () => {
    const secret = "sk_live_1234567890123456";

    const matches = detectSecrets(`api_key=${secret}`, {}, [secret]);

    expect(matches).toHaveLength(1);
  });

  it("returns an empty array for empty or invalid input", () => {
    expect(detectSecrets("")).toEqual([]);
    expect(detectSecrets(null)).toEqual([]);
  });
});

describe("redactText", () => {
  it("redacts secrets while preserving surrounding safe context", () => {
    const text =
      "2026-12-04 INFO api_key=sk_live_1234567890123456 request completed";

    const result = redactText(text);

    expect(result.redactedText).toBe(
      "2026-12-04 INFO api_key=[REDACTED:API_KEY] request completed",
    );
    expect(result.totalRedactions).toBe(1);
    expect(result.counts.API_KEY).toBe(1);
  });

  it("redacts multiple secret categories in the same text", () => {
    const text = "api_key=sk_live_1234567890123456 password=admin123";

    const result = redactText(text);

    expect(result.totalRedactions).toBe(2);
    expect(result.counts.API_KEY).toBe(1);
    expect(result.counts.PASSWORD).toBe(1);
    expect(result.redactedText).toContain("[REDACTED:API_KEY]");
    expect(result.redactedText).toContain("[REDACTED:PASSWORD]");
  });

  it("redacts repeated occurrences and counts each one", () => {
    const result = redactText("token=PRIVATE-123 again=PRIVATE-123", {}, [
      "PRIVATE-123",
    ]);

    expect(result.totalRedactions).toBe(2);
    expect(result.counts.CUSTOM_SECRET).toBe(2);
    expect(result.redactedText).toBe(
      "token=[REDACTED:CUSTOM_SECRET] again=[REDACTED:CUSTOM_SECRET]",
    );
  });

  it("leaves ordinary text unchanged when no secrets are detected", () => {
    const text = "INFO application started successfully";

    const result = redactText(text);

    expect(result.redactedText).toBe(text);
    expect(result.totalRedactions).toBe(0);
    expect(result.counts).toEqual({});
  });

  it("does not mutate the original text", () => {
    const text = "password=admin123";
    const originalText = text;

    redactText(text);

    expect(text).toBe(originalText);
  });

  it("preserves line breaks and safe log context", () => {
    const text = [
      "INFO application started",
      "ERROR api_key=sk_live_1234567890123456",
      "INFO request completed",
    ].join("\n");

    const result = redactText(text);

    expect(result.redactedText).toBe(
      [
        "INFO application started",
        "ERROR api_key=[REDACTED:API_KEY]",
        "INFO request completed",
      ].join("\n"),
    );
  });

  it("redacts custom secrets even when built-in rules are disabled", () => {
    const result = redactText(
      "customer=INTERNAL-SECRET",
      {
        apiKey: false,
        jwt: false,
        password: false,
        creditCard: false,
        privateKey: false,
      },
      ["INTERNAL-SECRET"],
    );

    expect(result.totalRedactions).toBe(1);
    expect(result.redactedText).toBe("customer=[REDACTED:CUSTOM_SECRET]");
  });
});

describe("Sensitive Data Redaction Tool", () => {
  it("renders the input, detection rules, and result sections", () => {
    render(<App />);

    expect(screen.getByTestId("secret-redaction-engine")).toBeInTheDocument();
    expect(screen.getByTestId("source-text")).toBeInTheDocument();
    expect(screen.getByTestId("custom-secrets")).toBeInTheDocument();
    expect(screen.getByTestId("rule-api-key")).toBeChecked();
    expect(screen.getByTestId("rule-jwt")).toBeChecked();
    expect(screen.getByTestId("rule-password")).toBeChecked();
    expect(screen.getByTestId("rule-credit-card")).toBeChecked();
    expect(screen.getByTestId("rule-private-key")).toBeChecked();
  });

  it("redacts sensitive values and displays the total count", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(
      screen.getByTestId("source-text"),
      "INFO api_key=sk_live_1234567890123456 request completed",
    );

    await user.click(screen.getByTestId("redact-button"));

    expect(screen.getByTestId("redacted-output")).toHaveTextContent(
      "INFO api_key=[REDACTED:API_KEY] request completed",
    );
    expect(screen.getByTestId("redaction-total")).toHaveTextContent(
      "1 total redaction",
    );
    expect(screen.getByTestId("redaction-summary")).toHaveTextContent(
      "API_KEY: 1",
    );
  });

  it("redacts custom secrets entered by the user", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(
      screen.getByTestId("source-text"),
      "user=admin token=INTERNAL-SECRET",
    );
    await user.type(screen.getByTestId("custom-secrets"), "INTERNAL-SECRET");
    await user.click(screen.getByTestId("redact-button"));

    expect(screen.getByTestId("redacted-output")).toHaveTextContent(
      "user=admin token=[REDACTED:CUSTOM_SECRET]",
    );
  });

  it("does not redact a category when its rule is disabled", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByTestId("rule-api-key"));
    await user.type(
      screen.getByTestId("source-text"),
      "api_key=sk_live_1234567890123456",
    );
    await user.click(screen.getByTestId("redact-button"));

    expect(screen.getByTestId("redacted-output")).toHaveTextContent(
      "api_key=sk_live_1234567890123456",
    );
    expect(screen.getByTestId("redaction-total")).toHaveTextContent(
      "0 total redactions",
    );
    expect(screen.getByTestId("redaction-empty-state")).toBeInTheDocument();
  });

  it("shows an empty state when no secrets are detected", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(
      screen.getByTestId("source-text"),
      "INFO application started successfully",
    );
    await user.click(screen.getByTestId("redact-button"));

    expect(screen.getByTestId("redacted-output")).toHaveTextContent(
      "INFO application started successfully",
    );
    expect(screen.getByTestId("redaction-empty-state")).toBeInTheDocument();
  });

  it("clears the input, custom secrets, and results", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByTestId("source-text"), "password=admin123");
    await user.type(screen.getByTestId("custom-secrets"), "CUSTOM-SECRET");
    await user.click(screen.getByTestId("redact-button"));

    expect(screen.getByTestId("redacted-output")).toBeInTheDocument();

    await user.click(screen.getByTestId("clear-button"));

    expect(screen.getByTestId("source-text")).toHaveValue("");
    expect(screen.getByTestId("custom-secrets")).toHaveValue("");
    expect(screen.queryByTestId("redacted-output")).not.toBeInTheDocument();
    expect(screen.queryByTestId("redaction-total")).not.toBeInTheDocument();
  });

  it("clears stale results when the source text changes", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByTestId("source-text"), "password=admin123");
    await user.click(screen.getByTestId("redact-button"));

    expect(screen.getByTestId("redacted-output")).toBeInTheDocument();

    await user.type(screen.getByTestId("source-text"), " safe");

    expect(screen.queryByTestId("redacted-output")).not.toBeInTheDocument();
  });
});

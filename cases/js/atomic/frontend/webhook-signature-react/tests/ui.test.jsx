import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { webcrypto } from "node:crypto";
import { App } from "../src/App.jsx";

beforeEach(() => {
  vi.stubGlobal("crypto", webcrypto);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("Webhook Signature Verification Lab", () => {
  it("renders the signing and verification controls", () => {
    render(<App />);

    expect(screen.getByTestId("webhook-signature-lab")).toBeInTheDocument();
    expect(screen.getByTestId("payload-input")).toBeInTheDocument();
    expect(screen.getByTestId("secret-input")).toBeInTheDocument();
    expect(screen.getByTestId("timestamp-input")).toBeInTheDocument();
    expect(screen.getByTestId("tolerance-input")).toBeInTheDocument();
    expect(screen.getByTestId("signature-input")).toBeInTheDocument();
  });

  it("generates a correctly formatted HMAC signature header", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByTestId("generate-signature"));

    await waitFor(() => {
      expect(screen.getByTestId("generated-signature").textContent).toMatch(
        /^t=\d+,v1=[a-f0-9]{64}$/,
      );
    });

    expect(screen.getByTestId("signature-input")).toHaveValue(
      screen.getByTestId("generated-signature").textContent,
    );
  });

  it("accepts a valid signature and rejects its reuse as a replay", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByTestId("generate-signature"));
    await waitFor(() => {
      expect(screen.getByTestId("signature-input").value).toMatch(
        /^t=\d+,v1=[a-f0-9]{64}$/,
      );
    });

    await user.click(screen.getByTestId("verify-signature"));

    await waitFor(() => {
      expect(screen.getByTestId("verification-result")).toHaveTextContent(
        "Signature verified successfully.",
      );
    });

    await user.click(screen.getByTestId("verify-signature"));

    await waitFor(() => {
      expect(screen.getByTestId("verification-result")).toHaveTextContent(
        /Replay detected/i,
      );
    });
  });

  it("rejects a modified signature", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByTestId("generate-signature"));

    await waitFor(() => {
      expect(screen.getByTestId("signature-input").value).toMatch(
        /^t=\d+,v1=[a-f0-9]{64}$/,
      );
    });

    const signatureInput = screen.getByTestId("signature-input");
    const original = signatureInput.value;
    const lastCharacter = original.at(-1);
    const replacement = lastCharacter === "0" ? "1" : "0";

    await user.clear(signatureInput);
    await user.type(signatureInput, `${original.slice(0, -1)}${replacement}`);
    await user.click(screen.getByTestId("verify-signature"));

    await waitFor(() => {
      expect(screen.getByTestId("verification-result")).toHaveTextContent(
        "Signature verification failed.",
      );
    });
  });

  it("rejects a signature outside the timestamp tolerance", async () => {
    const user = userEvent.setup();
    render(<App />);

    const timestampInput = screen.getByTestId("timestamp-input");

    await user.clear(timestampInput);
    await user.type(timestampInput, "1000");
    await user.click(screen.getByTestId("generate-signature"));

    await waitFor(() => {
      expect(screen.getByTestId("signature-input").value).toMatch(
        /^t=1000,v1=[a-f0-9]{64}$/,
      );
    });

    await user.click(screen.getByTestId("verify-signature"));

    await waitFor(() => {
      expect(screen.getByTestId("verification-result")).toHaveTextContent(
        "Timestamp is outside the allowed tolerance.",
      );
    });
  });

  it("rejects malformed signature headers", async () => {
    const user = userEvent.setup();
    render(<App />);

    const signatureInput = screen.getByTestId("signature-input");

    await user.type(signatureInput, "invalid-header");
    await user.click(screen.getByTestId("verify-signature"));

    await waitFor(() => {
      expect(screen.getByTestId("verification-result")).toHaveTextContent(
        "Malformed signature header.",
      );
    });
  });

  it("does not consume a signature when verification fails", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByTestId("generate-signature"));

    await waitFor(() => {
      expect(screen.getByTestId("signature-input").value).toMatch(
        /^t=\d+,v1=[a-f0-9]{64}$/,
      );
    });

    const signatureInput = screen.getByTestId("signature-input");
    const original = signatureInput.value;

    await user.clear(signatureInput);
    await user.type(signatureInput, "invalid-header");
    await user.click(screen.getByTestId("verify-signature"));

    await waitFor(() => {
      expect(screen.getByTestId("verification-result")).toHaveTextContent(
        "Malformed signature header.",
      );
    });

    await user.clear(signatureInput);
    await user.type(signatureInput, original);
    await user.click(screen.getByTestId("verify-signature"));

    await waitFor(() => {
      expect(screen.getByTestId("verification-result")).toHaveTextContent(
        "Signature verified successfully.",
      );
    });
  });
});

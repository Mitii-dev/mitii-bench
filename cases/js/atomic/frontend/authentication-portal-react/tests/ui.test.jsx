import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { App } from "../src/App.jsx";

const SESSION_KEY = "authPortalSession";
const RECOVERY_KEY = "authPortalUsedRecoveryCodes";
const DEMO_EMAIL = "demo@example.com";
const DEMO_PASSWORD = "SecurePass123!";

function signInWithPassword() {
  fireEvent.change(screen.getByTestId("email-input"), {
    target: { value: DEMO_EMAIL },
  });

  fireEvent.change(screen.getByTestId("password-input"), {
    target: { value: DEMO_PASSWORD },
  });

  fireEvent.click(screen.getByTestId("signin-submit"));
}

function completeMfa() {
  fireEvent.change(screen.getByTestId("mfa-code"), {
    target: { value: "123456" },
  });

  fireEvent.click(screen.getByTestId("mfa-submit"));
}

describe("Authentication Portal", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("renders the sign-in form", () => {
    render(<App />);

    expect(screen.getByTestId("authentication-portal")).toBeInTheDocument();
    expect(screen.getByTestId("signin-form")).toBeInTheDocument();
    expect(screen.getByTestId("email-input")).toBeInTheDocument();
    expect(screen.getByTestId("password-input")).toBeInTheDocument();
    expect(screen.getByTestId("signin-submit")).toBeInTheDocument();
    expect(screen.getByTestId("passkey-signin")).toBeInTheDocument();
  });

  it("validates empty sign-in fields", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("password-input"), {
      target: { value: "" },
    });

    fireEvent.click(screen.getByTestId("signin-submit"));

    expect(screen.getByTestId("signin-error")).toHaveTextContent(
      "Enter your email and password.",
    );
    expect(screen.queryByTestId("mfa-challenge")).not.toBeInTheDocument();
  });

  it("rejects invalid credentials", () => {
    render(<App />);

    fireEvent.change(screen.getByTestId("email-input"), {
      target: { value: "wrong@example.com" },
    });

    fireEvent.change(screen.getByTestId("password-input"), {
      target: { value: "wrong-password" },
    });

    fireEvent.click(screen.getByTestId("signin-submit"));

    expect(screen.getByTestId("signin-error")).toHaveTextContent(
      "Invalid email or password",
    );
    expect(screen.queryByTestId("mfa-challenge")).not.toBeInTheDocument();
  });

  it("requires MFA after valid password authentication", () => {
    render(<App />);

    signInWithPassword();

    expect(screen.getByTestId("mfa-challenge")).toBeInTheDocument();
    expect(screen.getByTestId("mfa-code")).toBeInTheDocument();
    expect(screen.getByTestId("mfa-submit")).toBeInTheDocument();
    expect(screen.queryByTestId("protected-dashboard")).not.toBeInTheDocument();
  });

  it("rejects an invalid MFA code and allows retry", () => {
    render(<App />);
    signInWithPassword();

    fireEvent.change(screen.getByTestId("mfa-code"), {
      target: { value: "000000" },
    });

    fireEvent.click(screen.getByTestId("mfa-submit"));

    expect(screen.getByTestId("mfa-error")).toHaveTextContent(
      "Invalid verification code",
    );
    expect(screen.queryByTestId("protected-dashboard")).not.toBeInTheDocument();

    fireEvent.change(screen.getByTestId("mfa-code"), {
      target: { value: "123456" },
    });

    fireEvent.click(screen.getByTestId("mfa-submit"));

    expect(screen.getByTestId("protected-dashboard")).toBeInTheDocument();
  });

  it("creates a session after successful MFA", () => {
    render(<App />);
    signInWithPassword();
    completeMfa();

    expect(screen.getByTestId("protected-dashboard")).toBeInTheDocument();
    expect(screen.getByTestId("session-status")).toHaveTextContent(
      "Active session",
    );

    const session = JSON.parse(localStorage.getItem(SESSION_KEY));

    expect(session.email).toBe(DEMO_EMAIL);
    expect(session.method).toBe("mfa");
    expect(session.expiresAt).toBeGreaterThan(Date.now());
  });

  it("simulates passkey failure and supports retry", () => {
    render(<App />);

    fireEvent.click(
      screen.getByRole("checkbox", {
        name: "Simulate passkey failure",
      }),
    );

    fireEvent.click(screen.getByTestId("passkey-signin"));

    expect(screen.getByTestId("signin-error")).toHaveTextContent(
      "Passkey authentication failed",
    );
    expect(screen.queryByTestId("protected-dashboard")).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId("retry-signin"));
    fireEvent.click(screen.getByTestId("passkey-signin"));

    expect(screen.getByTestId("protected-dashboard")).toBeInTheDocument();
  });

  it("allows successful passkey authentication", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("passkey-signin"));

    expect(screen.getByTestId("protected-dashboard")).toBeInTheDocument();

    const session = JSON.parse(localStorage.getItem(SESSION_KEY));
    expect(session.method).toBe("passkey");
  });

  it("allows recovery-code authentication", () => {
    render(<App />);
    signInWithPassword();

    fireEvent.click(screen.getByTestId("recovery-toggle"));

    expect(screen.getByTestId("recovery-code")).toBeInTheDocument();

    fireEvent.change(screen.getByTestId("recovery-code"), {
      target: { value: "RECOVER-2026-ALPHA" },
    });

    fireEvent.click(screen.getByTestId("recovery-submit"));

    expect(screen.getByTestId("protected-dashboard")).toBeInTheDocument();

    const usedCodes = JSON.parse(localStorage.getItem(RECOVERY_KEY));
    expect(usedCodes).toContain("RECOVER-2026-ALPHA");
  });

  it("rejects a previously consumed recovery code", () => {
    localStorage.setItem(RECOVERY_KEY, JSON.stringify(["RECOVER-2026-ALPHA"]));

    render(<App />);
    signInWithPassword();

    fireEvent.click(screen.getByTestId("recovery-toggle"));

    fireEvent.change(screen.getByTestId("recovery-code"), {
      target: { value: "RECOVER-2026-ALPHA" },
    });

    fireEvent.click(screen.getByTestId("recovery-submit"));

    expect(screen.getByTestId("mfa-error")).toHaveTextContent(
      "Invalid or already used recovery code",
    );
    expect(screen.queryByTestId("protected-dashboard")).not.toBeInTheDocument();
  });

  it("allows navigation between protected views", () => {
    render(<App />);
    fireEvent.click(screen.getByTestId("passkey-signin"));

    fireEvent.click(screen.getByRole("button", { name: "Account" }));

    expect(screen.getByTestId("protected-account")).toBeInTheDocument();
    expect(screen.queryByTestId("protected-dashboard")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Dashboard" }));

    expect(screen.getByTestId("protected-dashboard")).toBeInTheDocument();
  });

  it("logs out and removes protected access", () => {
    render(<App />);
    fireEvent.click(screen.getByTestId("passkey-signin"));

    fireEvent.click(screen.getByTestId("logout-button"));

    expect(screen.getByTestId("signin-form")).toBeInTheDocument();
    expect(screen.queryByTestId("protected-dashboard")).not.toBeInTheDocument();
    expect(localStorage.getItem(SESSION_KEY)).toBeNull();
  });

  it("restores a valid session after remounting", () => {
    const session = {
      email: DEMO_EMAIL,
      method: "passkey",
      expiresAt: Date.now() + 300000,
    };

    localStorage.setItem(SESSION_KEY, JSON.stringify(session));

    const { unmount } = render(<App />);
    expect(screen.getByTestId("protected-dashboard")).toBeInTheDocument();

    unmount();
    render(<App />);

    expect(screen.getByTestId("protected-dashboard")).toBeInTheDocument();
  });

  it("rejects an expired persisted session", () => {
    localStorage.setItem(
      SESSION_KEY,
      JSON.stringify({
        email: DEMO_EMAIL,
        method: "mfa",
        expiresAt: Date.now() - 1000,
      }),
    );

    render(<App />);

    expect(screen.getByTestId("signin-form")).toBeInTheDocument();
    expect(screen.queryByTestId("protected-dashboard")).not.toBeInTheDocument();
    expect(localStorage.getItem(SESSION_KEY)).toBeNull();
  });

  it("expires an active session when its lifetime ends", () => {
    vi.useFakeTimers();

    render(<App />);
    fireEvent.click(screen.getByTestId("passkey-signin"));

    expect(screen.getByTestId("protected-dashboard")).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(SESSION_DURATION_FOR_TEST);
    });

    expect(screen.getByTestId("signin-form")).toBeInTheDocument();
    expect(screen.getByTestId("session-expired")).toBeInTheDocument();
    expect(localStorage.getItem(SESSION_KEY)).toBeNull();
  });

  it("synchronizes logout from another tab", () => {
    render(<App />);
    fireEvent.click(screen.getByTestId("passkey-signin"));

    act(() => {
      window.dispatchEvent(
        new StorageEvent("storage", {
          key: SESSION_KEY,
          oldValue: JSON.stringify({
            email: DEMO_EMAIL,
            expiresAt: Date.now() + 300000,
          }),
          newValue: null,
        }),
      );
    });

    expect(screen.getByTestId("signin-form")).toBeInTheDocument();
    expect(screen.queryByTestId("protected-dashboard")).not.toBeInTheDocument();
  });

  it("handles malformed persisted session data", () => {
    localStorage.setItem(SESSION_KEY, "{invalid-json");

    expect(() => render(<App />)).not.toThrow();
    expect(screen.getByTestId("signin-form")).toBeInTheDocument();
  });
});

const SESSION_DURATION_FOR_TEST = 5 * 60 * 1000;
